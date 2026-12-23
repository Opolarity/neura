import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useUserProfile } from "@/modules/auth";
import { toast } from "@/shared/hooks/use-toast";
import { returnsService } from "../services/Returns.service";
import { typesByModuleCode, getBusinessAccountIsActiveTrue } from "@/shared/services/service";
import { PaginationState } from "@/shared/components/pagination/Pagination";
import {
    Order,
    OrderProduct,
    ReturnProduct,
    ExchangeProduct,
    ReturnType,
    Situation,
    DocumentHeader,
    SavedReturnPayment,
    RefundBase,
    ReturnableOrder,
    PaymentMethodOption,
    BusinessAccountOption,
} from "../types/Returns.types";
import { invokeFunction } from "@/integrations/supabase/invokeFunction";
import { toastError } from "@/shared/utils/toastError";
import { measure } from "@/lib/rum";
import { returnMovesMoney, useReturnPayments } from "./useReturnPayments";
import { settleReturn } from "../utils/refund";
import { isSelectable, type ReturnChoice } from "../utils/returnableOrder";
import { getReturnLabels } from "../utils/returnLabels";
import { getExchangeStockError } from "../utils/exchangeStock";

const NO_SAVED_PAYMENTS: SavedReturnPayment[] = [];

interface UseCreateReturnOptions {
    /** Pedido ya elegido (desde la venta): no se carga la lista para buscarlo. */
    orderId?: number;
    /** Qué hacer al terminar. Por omisión vuelve a la lista. */
    onCreated?: () => void;
}

export const useCreateReturn = ({ orderId, onCreated }: UseCreateReturnOptions = {}) => {
    const navigate = useNavigate();
    const { ensureProfile } = useUserProfile();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    // El botón tarda un instante en desactivarse: dos clics seguidos crearían dos.
    const submitting = useRef(false);
    const [showOrderModal, setShowOrderModal] = useState(true);
    const [returnTypes, setReturnTypes] = useState<ReturnType[]>([]);
    const [situations, setSituations] = useState<Situation[]>([]);
    const [documentTypes, setDocumentTypes] = useState<any[]>([]);
    const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>([]);
    const [businessAccounts, setBusinessAccounts] = useState<BusinessAccountOption[]>([]);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    // Cambio del que parte este, si el cliente trae un producto recibido en otro
    const [parentReturnId, setParentReturnId] = useState<number | null>(null);
    const [selectedReturnType, setSelectedReturnType] = useState<string>("");
    const [returnTypeCode, setReturnTypeCode] = useState<string>("");
    const [orderProducts, setOrderProducts] = useState<OrderProduct[]>([]);
    const [moduleId, setModuleId] = useState<number>(0);
    const [userProfile, setUserProfile] = useState<any>(null);
    const [orderTotal, setOrderTotal] = useState<number>(0);
    const [refundBase, setRefundBase] = useState<RefundBase | null>(null);
    const [orderSituationCode, setOrderSituationCode] = useState<string>("");
    const [orderSituationName, setOrderSituationName] = useState<string>("");

    // Form fields
    const [reason, setReason] = useState("");
    const [documentType, setDocumentType] = useState("");
    const [documentNumber, setDocumentNumber] = useState("");
    const [shippingReturn, setShippingReturn] = useState(false);
    const [shippingCost, setShippingCost] = useState<number>(0);
    const [situationId, setSituationId] = useState("");
    const [returnProducts, setReturnProducts] = useState<ReturnProduct[]>([]);
    const [exchangeProducts, setExchangeProducts] = useState<ExchangeProduct[]>([]);

    // Pop-up: pedidos para elegir y lo elegido
    const [orders, setOrders] = useState<ReturnableOrder[]>([]);
    const [ordersSearch, setOrdersSearch] = useState("");
    const [ordersPagination, setOrdersPagination] = useState<PaginationState>({ p_page: 1, p_size: 5, total: 0 });
    const [ordersLoading, setOrdersLoading] = useState(true);
    const ordersRequest = useRef(0);
    const [pickedOrder, setPickedOrder] = useState<ReturnableOrder | null>(null);
    const [confirmingKey, setConfirmingKey] = useState<string | null>(null);

    useEffect(() => {
        loadInitialData();
        if (!orderId) fetchOrders(1, "");
    }, []);

    const loadInitialData = async () => {
        try {
            const profileData = await ensureProfile();
            if (!profileData) throw new Error("Usuario no autenticado");

            setUserProfile(profileData);

            const moduleData = await returnsService.getModuleInfo("RTU");
            setModuleId(moduleData.id);

            const [typesData, situationsData, docTypesData, paymentMethodsData, businessAccountsData, orderData] = await Promise.all([
                typesByModuleCode("RTU"),
                returnsService.getSituations(moduleData.id),
                returnsService.getDocumentTypes(),
                returnsService.getPaymentMethods(),
                getBusinessAccountIsActiveTrue(),
                orderId ? returnsService.getDocumentProducts({ order_id: orderId }) : null,
            ]);

            setReturnTypes(typesData as ReturnType[]);
            const loadedSituations: Situation[] =
                (situationsData || []).map((s: any) => ({
                    ...s,
                    code: s.code || s.statuses?.code,
                    status_id: s.status_id,
                }));
            setSituations(loadedSituations);
            // Lo habitual es registrarlo cuando el producto ya volvió: «Aceptado» sale elegido.
            const accepted = loadedSituations.find((s) => s.code?.endsWith("PHY"));
            if (accepted) setSituationId(accepted.id.toString());
            setDocumentTypes(docTypesData);
            setPaymentMethods(paymentMethodsData);
            setBusinessAccounts(businessAccountsData);

            const header = orderData?.header;
            if (header?.return_summary) {
                setPickedOrder({
                    ...header.return_summary,
                    id: header.order_id,
                    date: null,
                    customer_name: header.customer_name,
                    document_number: header.customer_document_number,
                    total: header.total,
                    status_code: header.order_situation?.status_code ?? null,
                    situation_name: header.order_situation_name,
                });
            }
        } catch (error: any) {
            console.error("Error loading data:", error);
            toastError(error, "Error al cargar los datos");
        } finally {
            setLoading(false);
        }
    };

    const fetchOrders = async (page: number, search: string) => {
        const request = ++ordersRequest.current;
        setOrdersLoading(true);
        setPickedOrder(null);
        try {
            const data = await invokeFunction("get-return-order-and-return", {
                body: { order: true, returns: false, size: ordersPagination.p_size, page, search: search.trim() || null },
            });
            if (request !== ordersRequest.current) return;

            const items: ReturnableOrder[] = data?.data ?? [];
            const total = data?.page?.total ?? data?.total_rows ?? items.length;
            setOrders(items);
            // Si la búsqueda deja un solo pedido, sus opciones salen abiertas.
            if (search.trim() && items.length === 1 && isSelectable(items[0])) setPickedOrder(items[0]);
            setOrdersPagination((prev) => ({ ...prev, p_page: page, total }));
        } catch (error) {
            if (request !== ordersRequest.current) return;
            console.error("Error fetching orders:", error);
            toastError(error, "Error al cargar los pedidos");
        } finally {
            if (request === ordersRequest.current) setOrdersLoading(false);
        }
    };

    const handleOrdersSearch = (search: string) => {
        setOrdersSearch(search);
        fetchOrders(1, search);
    };

    const handleOrdersPageChange = (page: number) => fetchOrders(page, ordersSearch);

    const handleChoose = async (choice: ReturnChoice) => {
        const selectedType = returnTypes.find((t) => t.code === choice.code);
        if (!pickedOrder || !selectedType) return;
        const originReturnId = choice.fromReturnId;

        setConfirmingKey(choice.key);
        try {
            const response = originReturnId
                ? await returnsService.getDocumentProducts({ return_id: originReturnId })
                : await returnsService.getDocumentProducts({ order_id: pickedOrder.id });

            const products = response?.products ?? [];
            const header: Partial<DocumentHeader> = response?.header ?? {};

            const orderProductsData: OrderProduct[] = products.map((p: any) => ({
                id: p.id,
                product_variation_id: p.product_variation_id,
                product_name: p.product_name,
                sku: p.sku ?? '',
                quantity: p.quantity,
                pending_quantity: p.pending_quantity ?? undefined,
                product_price: p.product_price,
                product_discount: p.product_discount ?? 0,
                terms: p.terms ?? [],
            }));
            const returnable = orderProductsData.filter((p) => (p.pending_quantity ?? p.quantity) > 0);
            if (returnable.length === 0) {
                toast({
                    title: originReturnId
                        ? "Este cambio ya no tiene productos por cambiar"
                        : "Esta venta ya no tiene productos por devolver",
                    variant: "destructive",
                });
                return;
            }

            // Un cambio que parte de otro también se registra sobre el pedido original.
            setSelectedReturnType(selectedType.id.toString());
            setReturnTypeCode(choice.code);
            setParentReturnId(originReturnId);
            setSelectedOrder({
                id: pickedOrder.id,
                document_number: pickedOrder.document_number ?? "",
                customer_name: pickedOrder.customer_name ?? "",
                customer_lastname: pickedOrder.customer_lastname ?? "",
                total: pickedOrder.total,
                created_at: pickedOrder.date || pickedOrder.created_at || "",
                document_type: 1,
                shipping_cost: null,
            });
            setOrderProducts(orderProductsData);
            setDocumentType((header.document_type || 1).toString());
            setDocumentNumber(header.customer_document_number || pickedOrder.document_number || "");
            setShippingCost(header.shipping_cost || 0);
            setOrderTotal(header.total || pickedOrder.total);
            setRefundBase(header.refund_base ?? null);

            const situationCode = (header as any).order_situation?.code || '';
            const situationName =
                (header as any).order_situation?.name ||
                (header as any).order_situation_name ||
                '';
            setOrderSituationCode(situationCode);
            setOrderSituationName(situationName);
            if (situationCode.includes('VIR')) {
                setSituations((prev) => prev.filter((s) => s.code === 'PHY' || s.code === 'HDN'));
            }

            if (choice.code === "DVT") {
                // La total devuelve lo que queda de cada producto. Lo pendiente viene
                // por variación: si está en varias líneas, se reparte entre ellas.
                const pendingByVariation = new Map<number, number>();
                const lines = returnable.map((p) => {
                    const pending = pendingByVariation.get(p.product_variation_id)
                        ?? p.pending_quantity ?? p.quantity;
                    const quantity = Math.min(p.quantity, pending);
                    pendingByVariation.set(p.product_variation_id, pending - quantity);
                    return { ...p, quantity };
                }).filter((p) => p.quantity > 0);
                const allProducts: ReturnProduct[] = lines.map((p) => ({
                    product_variation_id: p.product_variation_id,
                    quantity: p.quantity,
                    product_name: p.product_name ?? '',
                    sku: p.sku ?? '',
                    variation_name: p.terms?.map(t => t.term_name).join(' / ') ?? '',
                    // T-630: product_discount es un MONTO por unidad, no un porcentaje.
                    price: p.product_price - p.product_discount,
                    output: false,
                    maxQuantity: p.quantity,
                }));
                setReturnProducts(allProducts);
            }

            setShowOrderModal(false);
        } catch (error) {
            console.error("Error loading order products:", error);
            toastError(error, "Error al cargar los productos de la orden");
        } finally {
            setConfirmingKey(null);
        }
    };

    // ── Return products ────────────────────────────────────────────────────────
    const toggleReturnProduct = (product: OrderProduct, quantity: number) => {
        const existing = returnProducts.find(
            (p) => p.product_variation_id === product.product_variation_id
        );

        if (quantity === 0 && existing) {
            setReturnProducts(
                returnProducts.filter((p) => p.product_variation_id !== product.product_variation_id)
            );
        } else if (quantity > 0) {
            const newProduct: ReturnProduct = {
                product_variation_id: product.product_variation_id,
                quantity,
                product_name: product.product_name ?? product.variations?.products?.title ?? '',
                sku: product.sku ?? product.variations?.sku ?? '',
                variation_name: product.terms?.map(t => t.term_name).join(' / ') ?? '',
                // T-630: product_discount es un MONTO por unidad, no un porcentaje.
                price: product.product_price - product.product_discount,
                output: false,
                maxQuantity: product.pending_quantity ?? product.quantity,
            };

            if (existing) {
                setReturnProducts(
                    returnProducts.map((p) =>
                        p.product_variation_id === product.product_variation_id ? newProduct : p
                    )
                );
            } else {
                setReturnProducts([...returnProducts, newProduct]);
            }
        }
    };

    const removeReturnProduct = (variationId: number) => {
        setReturnProducts((prev) => prev.filter((p) => p.product_variation_id !== variationId));
    };

    // ── Exchange products ──────────────────────────────────────────────────────
    const addExchangeProduct = (product: any) => {
        const termsNames = product.terms?.map((t: any) => t.name).join(" - ") || "";
        const newProduct: ExchangeProduct = {
            variation_id: product.variationId,
            product_name: product.productTitle,
            variation_name: termsNames,
            sku: product.sku || "",
            quantity: 1,
            price: product.prices?.[0]?.price || 0,
            discount: 0,
            linked_return_index: null,
            imageUrl: product.imageUrl,
            stock: product.stock,
            stock_type_id: product.stock_type_id ?? undefined,
        };
        setExchangeProducts([...exchangeProducts, newProduct]);
    };

    const removeExchangeProduct = (index: number) => {
        setExchangeProducts(exchangeProducts.filter((_, i) => i !== index));
    };

    const updateExchangeProduct = (index: number, field: string, value: any) => {
        setExchangeProducts(
            exchangeProducts.map((p, i) => (i === index ? { ...p, [field]: value } : p))
        );
    };

    // ── Totals ─────────────────────────────────────────────────────────────────
    const calculateReturnTotal = () => {
        return returnProducts.reduce((sum, p) => sum + p.price * p.quantity, 0);
    };

    const calculateExchangeTotal = () => {
        return exchangeProducts.reduce((sum, p) => {
            const discountedPrice = p.price * (1 - p.discount / 100);
            return sum + discountedPrice * p.quantity;
        }, 0);
    };

    const calculateDifference = () => {
        return calculateReturnTotal() - calculateExchangeTotal();
    };

    // Positive = customer must pay; negative = we must refund customer
    const settlement = settleReturn({
        returned: calculateReturnTotal(),
        exchanged: returnTypeCode === "CAM" ? calculateExchangeTotal() : 0,
        shipping: shippingReturn ? shippingCost : 0,
        base: refundBase,
    });

    const returnPayments = useReturnPayments({
        netDifference: settlement.net,
        enabled: returnMovesMoney(returnTypeCode, orderSituationCode),
        savedPayments: NO_SAVED_PAYMENTS,
        paymentMethods,
    });

    const getSelectedSituation = () => {
        return situations.find((s) => s.id === parseInt(situationId));
    };

    // ── Submit ─────────────────────────────────────────────────────────────────
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (submitting.current) return;
        const labels = getReturnLabels(returnTypeCode);

        if (!selectedOrder || !selectedReturnType || !situationId) {
            toast({ title: "Complete todos los campos requeridos", variant: "destructive" });
            return;
        }

        if (!reason.trim()) {
            toast({ title: labels.reasonRequired, variant: "destructive" });
            return;
        }

        if (returnProducts.length === 0) {
            toast({ title: "Debe seleccionar al menos un producto a devolver", variant: "destructive" });
            return;
        }

        const stockError = returnTypeCode === "CAM"
            ? getExchangeStockError(exchangeProducts, returnProducts)
            : null;
        if (stockError) {
            toast({ title: stockError, variant: "destructive" });
            return;
        }

        const paymentsError = returnPayments.getPaymentsError();
        if (paymentsError) {
            toast({ title: paymentsError, variant: "destructive" });
            return;
        }

        submitting.current = true;
        setSaving(true);

        try {
          // RUM: se mide la operacion completa (varias llamadas)
          return await measure("devolucion_crear", async () => {
            const selectedSituation = getSelectedSituation();
            const situationCode = selectedSituation?.code || "VIR";

            const productsTotal = calculateReturnTotal();
            const totalRefundAmount = productsTotal; // SP adds shipping_cost automatically
            const totalExchangeDifference = returnTypeCode === 'CAM'
                ? calculateExchangeTotal() - (productsTotal + (shippingReturn ? shippingCost : 0))
                : -(productsTotal + (shippingReturn ? shippingCost : 0));

            const returnProductsPayload = returnProducts.map((p) => ({
                product_variation_id: p.product_variation_id,
                quantity: p.quantity,
                product_amount: p.price,
                output: false,
            }));

            const exchangeProductsPayload = exchangeProducts.map((p) => ({
                product_variation_id: p.variation_id,
                quantity: p.quantity,
                product_amount: p.price * (1 - p.discount / 100),
                output: true,
                vinculated_index: p.linked_return_index,
                stock_type_id: p.stock_type_id ?? null,
            }));

            const allProducts = [...returnProductsPayload, ...exchangeProductsPayload];

            const paymentsPayload = await returnPayments.buildPaymentsPayload();
            const firstPayment = paymentsPayload[0] ?? null;

            const payload = {
                module_code: "RTU",
                order_id: selectedOrder.id,
                parent_return_id: parentReturnId,
                return_type_id: parseInt(selectedReturnType),
                return_type_code: returnTypeCode,
                customer_document_number: documentNumber,
                customer_document_type_id: parseInt(documentType),
                reason,
                shipping_return: shippingReturn,
                shipping_cost: shippingReturn ? shippingCost : null,
                situation_id: parseInt(situationId),
                situation_code: situationCode,
                status_id: selectedSituation?.status_id || 1,
                module_id: moduleId,
                total_refund_amount: totalRefundAmount,
                total_exchange_difference: totalExchangeDifference,
                return_products: allProducts,
                payment_method_id: firstPayment?.payment_method_id ?? null,
                business_account_id: firstPayment?.business_account_id ?? null,
                payment_methods: paymentsPayload,
                branch_id: userProfile?.branch_id || 1,
                warehouse_id: userProfile?.warehouse_id || 1,
            };

            const data = await returnsService.createReturn(payload);

            if (!data?.success) {
                const errMsg = data?.error || data?.message || labels.createError;
                const errDetail = data?.detail || data?.hint || data?.details || "";
                const errCode = data?.code ? ` [${data.code}]` : "";
                const fullMsg = [errMsg, errDetail].filter(Boolean).join(" — ") + errCode;
                throw new Error(fullMsg);
            }

            toast({
                title: labels.created,
                description: returnPayments.remainingNotice,
                variant: "success",
            });
            if (onCreated) onCreated();
            else navigate("/returns");
          });
        } catch (error) {
            // Antes aquí se rearmaba el mensaje a mano (message + hint + código
            // + un JSON.parse sobre `error.context`, que es un Response y no un
            // string). Eso lo hace ya `invokeFunction`, y el detalle técnico va
            // a consola en vez de al toast.
            toastError(error, labels.createError);
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    };

    return {
        loading,
        saving,
        showOrderModal,
        setShowOrderModal,
        returnTypes,
        situations,
        documentTypes,
        paymentMethods,
        businessAccounts,
        selectedOrder,
        parentReturnId,
        selectedReturnType,
        returnTypeCode,
        orderProducts,
        reason,
        setReason,
        documentType,
        setDocumentType,
        documentNumber,
        setDocumentNumber,
        shippingReturn,
        setShippingReturn,
        shippingCost,
        setShippingCost,
        situationId,
        setSituationId,
        returnPayments,
        returnProducts,
        exchangeProducts,
        orders,
        ordersSearch,
        ordersPagination,
        ordersLoading,
        pickedOrder,
        confirmingKey,
        handleOrdersSearch,
        handleOrdersPageChange,
        setPickedOrder,
        handleChoose,
        toggleReturnProduct,
        removeReturnProduct,
        addExchangeProduct,
        removeExchangeProduct,
        updateExchangeProduct,
        orderTotal,
        orderSituationCode,
        orderSituationName,
        settlement,
        calculateReturnTotal,
        calculateExchangeTotal,
        calculateDifference,
        handleSubmit,
    };
};
