import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useUserProfile } from '@/modules/auth';
import { toast } from "@/shared/hooks/use-toast";
import { getBusinessAccountIsActiveTrue } from '@/shared/services/service';
import { returnsService } from '../services/Returns.service';
import {
    OrderProduct,
    ReturnProduct,
    ExchangeProduct,
    DocumentHeader,
    SavedReturnPayment,
    RefundBase,
    PaymentMethodOption,
    BusinessAccountOption,
} from '../types/Returns.types';
import { toastError } from "@/shared/utils/toastError";
import { returnMovesMoney, useReturnPayments } from "./useReturnPayments";
import { settleReturn } from "../utils/refund";
import { getReturnLabels } from "../utils/returnLabels";
import { getExchangeStockError } from "../utils/exchangeStock";

// Igual que al crear: lo que se devuelve es el precio ya descontado.
const unitPrice = (p: OrderProduct) => p.product_price - (p.product_discount ?? 0);

export const useEditReturn = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const { ensureProfile } = useUserProfile();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [situations, setSituations] = useState<any[]>([]);
    const [documentTypes, setDocumentTypes] = useState<any[]>([]);
    const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>([]);
    const [businessAccounts, setBusinessAccounts] = useState<BusinessAccountOption[]>([]);
    const [returnTypes, setReturnTypes] = useState<any[]>([]);
    const [selectedReturnType, setSelectedReturnType] = useState<string>('');
    const [returnTypeCode, setReturnTypeCode] = useState<string>('');
    const [orderSituationCode, setOrderSituationCode] = useState<string>('');
    const [orderSituationName, setOrderSituationName] = useState<string>('');
    const [orderProducts, setOrderProducts] = useState<OrderProduct[]>([]);
    const [displayOrderId, setDisplayOrderId] = useState<number>(0);
    // Cambio del que parte este, si la prenda venía de otro cambio
    const [parentReturnId, setParentReturnId] = useState<number | null>(null);
    const [moduleId, setModuleId] = useState<number>(0);
    const [userProfile, setUserProfile] = useState<any>(null);
    const [orderTotal, setOrderTotal] = useState<number>(0);
    const [refundBase, setRefundBase] = useState<RefundBase | null>(null);
    const [shippingCost, setShippingCost] = useState<number>(0);
    // Devolución del franquiciado (returns.code): llega por la API, sin pagos, y
    // sus cantidades solo se cambian desde el sistema del franquiciado. Aquí
    // solo se registra la nota, se acepta o se anula.
    const [franchiseCode, setFranchiseCode] = useState<string | null>(null);
    const isFranchiseReturn = !!franchiseCode;
    // Consignación: el dinero se liquida con el franquiciado, aquí no hay pagos.
    const [isConsignment, setIsConsignment] = useState(false);

    const [savedPayments, setSavedPayments] = useState<SavedReturnPayment[]>([]);
    // Diferencia de un retorno ya recibido, calculada en la base con sus líneas
    const [savedNetDifference, setSavedNetDifference] = useState<number | null>(null);

    // Form fields
    const [reason, setReason] = useState('');
    const [documentType, setDocumentType] = useState('');
    const [documentNumber, setDocumentNumber] = useState('');
    const [shippingReturn, setShippingReturn] = useState(false);
    const [situationId, setSituationId] = useState('');
    // Ya aceptada: solo se pueden registrar pagos
    const [isReceived, setIsReceived] = useState(false);
    const [returnProducts, setReturnProducts] = useState<ReturnProduct[]>([]);
    const [exchangeProducts, setExchangeProducts] = useState<ExchangeProduct[]>([]);

    useEffect(() => {
        if (id) loadReturnData();
    }, [id]);

    const loadReturnData = async () => {
        setLoading(true);
        try {
            const details = await returnsService.getReturnDetails(Number(id));

            // Si parte de otro cambio, las prendas son las que salieron en él
            const parentId: number | null = details.parent_return_id ?? null;
            const response = await returnsService.getDocumentProducts(
                parentId ? { return_id: parentId } : { order_id: details.order_id }
            );
            const rawOrderProducts = response?.products ?? [];
            const header: Partial<DocumentHeader> = response?.header ?? {};

            const returnProductsMap = new Map(
                (details.return_products || []).map((rp: any) => [rp.product_variation_id, rp.order_quantity])
            );
            // Lo pendiente ya descuenta este retorno: aquí se le repone lo suyo.
            const ownLines: { product_variation_id: number; return_quantity: number; output: boolean }[] =
                details.return_products || [];
            const ownQuantity = (variationId: number) =>
                ownLines
                    .filter((rp) => !rp.output && rp.product_variation_id === variationId)
                    .reduce((sum, rp) => sum + rp.return_quantity, 0);
            const orderProductsData: OrderProduct[] = rawOrderProducts.map((p: any) => ({
                id: p.id,
                product_variation_id: p.product_variation_id,
                product_name: p.product_name,
                sku: p.sku ?? '',
                quantity: !parentId && returnProductsMap.has(p.product_variation_id)
                    ? returnProductsMap.get(p.product_variation_id)
                    : p.quantity,
                pending_quantity: p.pending_quantity == null
                    ? undefined
                    : Math.min(
                        p.pending_quantity + ownQuantity(p.product_variation_id),
                        parentId ? p.quantity : Infinity,
                    ),
                product_price: p.product_price,
                product_discount: p.product_discount ?? 0,
                terms: p.terms ?? [],
            }));
            setDisplayOrderId(details.order_id);
            setParentReturnId(parentId);
            setShippingCost(header.shipping_cost || 0);
            setOrderTotal(header.total || 0);
            const docTypesData = await returnsService.getDocumentTypes();

            const profileData = await ensureProfile();
            if (!profileData) throw new Error('Usuario no autenticado');
            setUserProfile(profileData);

            const moduleData = await returnsService.getModuleInfo('RTU');
            setModuleId(moduleData.id);
            const [situationsData, typesData, paymentMethodsData, businessAccountsData] = await Promise.all([
                returnsService.getSituations(moduleData.id),
                returnsService.getTypes(moduleData.id, details.return_type_id),
                returnsService.getPaymentMethods(
                    false,
                    (details.payment_methods || []).map((pm: { payment_method_id: number }) => pm.payment_method_id),
                ),
                getBusinessAccountIsActiveTrue(),
            ]);

            const orderSituationCodeValue = details.order_situation?.code || '';
            const isVirtual = orderSituationCodeValue.includes('VIR');
            const filteredSituations = isVirtual
                ? (situationsData || []).filter((s: any) => s.code === 'PHY' || s.code === 'HDN')
                : (situationsData || []);

            setFranchiseCode(details.code ?? null);
            setIsConsignment(!!details.code || !!details.is_consignment);
            setIsReceived(details.situation_code === 'PHY');
            setReason(details.reason || '');
            setDocumentType(details.customer_document_type_id?.toString() || '');
            setDocumentNumber(details.customer_document_number);
            setShippingReturn(details.shipping_return);
            setSituationId(details.situation_id.toString());
            setSelectedReturnType(details.return_type_id.toString());
            setReturnTypeCode(details.return_type_code || '');
            setOrderSituationCode(orderSituationCodeValue);
            setOrderSituationName(details.order_situation?.name || details.order_situation_name || '');
            setOrderProducts(orderProductsData || []);
            setDocumentTypes(docTypesData || []);
            setSituations(filteredSituations);
            setReturnTypes(typesData || []);
            setPaymentMethods(paymentMethodsData || []);
            setBusinessAccounts(businessAccountsData || []);

            // output=false → prenda que ENTRA (devuelta a tienda)
            // output=true  → prenda que SALE (cambio al cliente)
            // La DVT del franquiciado no devuelve el pedido completo (solo lo que
            // le quedaba sin vender) y la de una venta ya devuelta en parte tampoco:
            // se muestran sus propias líneas. Sin líneas es la anulación de un pedido
            // con devolución de dinero.
            if (details.return_type_code === 'DVT' && !details.code && !details.return_products?.length) {
                const allOrderProducts = orderProductsData?.map((op) => ({
                    product_variation_id: op.product_variation_id,
                    quantity: op.quantity,
                    product_name: op.product_name ?? op.variations?.products?.title ?? '',
                    sku: op.sku ?? op.variations?.sku ?? '',
                    variation_name: op.terms?.map(t => t.term_name).join(' / ') ?? '',
                    price: unitPrice(op),
                    output: false,
                })) || [];
                setReturnProducts(allOrderProducts);
            } else {
                const formattedReturnProducts = (details.return_products || [])
                    .filter((rp: any) => !rp.output)
                    .map((rp: any) => {
                        const orderProd = orderProductsData.find(op => op.product_variation_id === rp.product_variation_id);
                        return {
                            product_variation_id: rp.product_variation_id,
                            quantity: rp.return_quantity,
                            product_name: rp.product_name || '',
                            sku: orderProd?.sku ?? '',
                            variation_name: orderProd?.terms?.map(t => t.term_name).join(' / ') ?? '',
                            price: rp.product_amount || 0,
                            output: false,
                        };
                    });
                setReturnProducts(formattedReturnProducts);
            }

            if (details.return_type_code === 'CAM') {
                const loadedExchangeProducts = (details.return_products || [])
                    .filter((rp: any) => rp.output)
                    .map((rp: any) => ({
                        variation_id: rp.product_variation_id,
                        product_name: rp.product_name || '',
                        variation_name: '',
                        sku: '',
                        quantity: rp.return_quantity,
                        price: rp.product_amount || 0,
                        discount: 0,
                        linked_return_index: null,
                        stock_type_id: rp.stock_type_id ?? undefined,
                    }));
                setExchangeProducts(loadedExchangeProducts);
            }

            setSavedPayments(
                (details.payment_methods || []).map((pm: any) => ({
                    id: pm.id,
                    paymentMethodId: pm.payment_method_id.toString(),
                    businessAccountId: pm.business_account_id?.toString() || '',
                    amount: Number(pm.amount) || 0,
                    voucherUrl: pm.voucher_url || undefined,
                }))
            );
            setSavedNetDifference(details.net_difference ?? null);
            // La del detalle no cuenta esta devolución; la de la cabecera sí.
            setRefundBase(details.refund_base ?? null);

        } catch (error: any) {
            console.error('Error loading return:', error);
            toastError(error, 'Error al cargar los datos');
            navigate('/returns');
        } finally {
            setLoading(false);
        }
    };

    const addReturnProduct = (orderProduct: OrderProduct, quantity: number = 1) => {
        const existingProduct = returnProducts.find(
            rp => rp.product_variation_id === orderProduct.product_variation_id
        );

        if (existingProduct) {
            toast({ title: 'Este producto ya fue agregado', variant: "destructive" });
            return;
        }

        const newReturnProduct: ReturnProduct = {
            product_variation_id: orderProduct.product_variation_id,
            quantity,
            product_name: orderProduct.product_name ?? orderProduct.variations?.products?.title ?? '',
            sku: orderProduct.sku ?? orderProduct.variations?.sku ?? '',
            variation_name: orderProduct.terms?.map(t => t.term_name).join(' / ') ?? '',
            price: unitPrice(orderProduct),
            output: false,
        };

        setReturnProducts([...returnProducts, newReturnProduct]);
    };

    const removeReturnProduct = (index: number) => {
        setReturnProducts(returnProducts.filter((_, i) => i !== index));
    };

    const updateReturnProductQuantity = (index: number, quantity: number) => {
        const orderProduct = orderProducts.find(
            op => op.product_variation_id === returnProducts[index].product_variation_id
        );

        const max = orderProduct?.pending_quantity ?? orderProduct?.quantity;
        if (max !== undefined && quantity > max) {
            toast({ title: `La cantidad no puede exceder ${max}`, variant: "destructive" });
            return;
        }

        const updated = [...returnProducts];
        updated[index].quantity = quantity;
        setReturnProducts(updated);
    };

    // ── Exchange products (same interface as CreateReturn's ReturnSelectionCambio) ──
    const addExchangeProduct = (product: any) => {
        const existingProduct = exchangeProducts.find(
            ep => ep.variation_id === product.variationId
        );

        if (existingProduct) {
            toast({ title: 'Este producto ya fue agregado', variant: "destructive" });
            return;
        }

        const termsNames = product.terms?.map((t: any) => t.name).join(' - ') || '';
        const newProduct: ExchangeProduct = {
            variation_id: product.variationId,
            product_name: product.productTitle,
            variation_name: termsNames,
            sku: product.sku || '',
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

    // ── Totals ────────────────────────────────────────────────────────────────────
    const calculateReturnTotal = () => {
        return returnProducts.reduce((sum, p) => sum + p.price * p.quantity, 0);
    };

    const calculateExchangeTotal = () => {
        return exchangeProducts.reduce((sum, p) => {
            return sum + p.price * (1 - p.discount / 100) * p.quantity;
        }, 0);
    };

    const calculateDifference = () => {
        return calculateReturnTotal() - calculateExchangeTotal();
    };

    const liveSettlement = settleReturn({
        returned: calculateReturnTotal(),
        exchanged: returnTypeCode === 'CAM' ? calculateExchangeTotal() : 0,
        shipping: shippingReturn ? shippingCost : 0,
        base: refundBase,
    });
    const settlement = isReceived && savedNetDifference !== null
        ? { ...liveSettlement, net: savedNetDifference }
        : liveSettlement;

    const currentSituation = situations.find(s => s.id === Number(situationId));
    const isCancelled = (currentSituation?.code || '').includes('HDN');

    const returnPayments = useReturnPayments({
        netDifference: settlement.net,
        enabled: !loading && !isCancelled && !isConsignment && returnMovesMoney(returnTypeCode, orderSituationCode),
        savedPayments,
        paymentMethods,
    });

    const calculateTotals = () => {
        const returnTotal = calculateReturnTotal();
        const newTotal = calculateExchangeTotal();
        return {
            returnTotal,
            newTotal,
            difference: newTotal - returnTotal,
        };
    };

    const handleSave = async () => {
        const labels = getReturnLabels(returnTypeCode);
        const paymentsError = returnPayments.getPaymentsError();
        if (paymentsError) {
            toast({ title: paymentsError, variant: "destructive" });
            return;
        }

        // Return recibido: solo se registran pagos, nada más se envía ni valida
        if (isReceived) {
            if (returnPayments.payments.length === 0) {
                toast({ title: 'No hay pagos nuevos que registrar', variant: "destructive" });
                return;
            }
            setSaving(true);
            try {
                await returnsService.updateReturnFull({
                    return_id: Number(id),
                    module_code: 'RTU',
                    payment_methods: await returnPayments.buildPaymentsPayload(),
                });

                toast({
                    title: 'Pagos registrados exitosamente',
                    description: returnPayments.remainingNotice,
                    variant: "success",
                });
                navigate('/returns');
            } catch (error: any) {
                console.error('Error registrando pagos:', error);
                // El mecanismo ya es el correcto — invokeFunction convierte el
                // contrato 200 + {success:false, error} en FunctionError y
                // errorMessageOf respeta el mensaje sin filtrarlo cuando el cuerpo
                // trae code/error_code, que es lo que los SP ahora devuelven. Este
                // texto es solo el fallback para cuando el error sí es técnico.
                toastError(error, 'No se pudieron registrar los pagos');
            } finally {
                setSaving(false);
            }
            return;
        }

        if (returnTypeCode === 'DVP' && returnProducts.length === 0) {
            toast({ title: 'Debe agregar al menos un producto a devolver', variant: "destructive" });
            return;
        }

        if (!situationId) {
            toast({ title: 'Debe seleccionar una situación', variant: "destructive" });
            return;
        }

        if (returnTypeCode === 'CAM') {
            if (returnProducts.length === 0) {
                toast({ title: 'Debe seleccionar productos a devolver', variant: "destructive" });
                return;
            }
            if (exchangeProducts.length === 0) {
                toast({ title: 'Debe agregar productos de cambio', variant: "destructive" });
                return;
            }
            // Al anular no sale nada: la reserva se libera.
            const stockError = currentSituation?.code === 'HDN'
                ? null
                : getExchangeStockError(exchangeProducts, returnProducts);
            if (stockError) {
                toast({ title: stockError, variant: "destructive" });
                return;
            }
        }

        setSaving(true);
        try {
            const productsTotal = calculateReturnTotal();
            const totalRefundAmount = productsTotal; // SP adds shipping_cost automatically
            const totalExchangeDifference = returnTypeCode === 'CAM'
                ? calculateExchangeTotal() - (productsTotal + (shippingReturn ? shippingCost : 0))
                : -(productsTotal + (shippingReturn ? shippingCost : 0));

            let allReturnProducts: any[] = returnProducts.map(p => ({
                product_variation_id: p.product_variation_id,
                quantity: p.quantity,
                product_amount: p.price,
                output: false,
            }));

            if (returnTypeCode === 'CAM' && exchangeProducts.length > 0) {
                allReturnProducts = [
                    ...allReturnProducts,
                    ...exchangeProducts.map(p => ({
                        product_variation_id: p.variation_id,
                        quantity: p.quantity,
                        product_amount: p.price * (1 - p.discount / 100),
                        output: true,
                        stock_type_id: p.stock_type_id ?? null,
                    })),
                ];
            }

            const selectedSituation = situations.find(s => s.id === Number(situationId));

            const payload = {
                return_id: Number(id),
                return_type_id: Number(selectedReturnType),
                return_type_code: returnTypeCode,
                customer_document_type_id: documentType ? Number(documentType) : 0,
                customer_document_number: documentNumber,
                reason: reason || '',
                shipping_return: shippingReturn,
                shipping_cost: shippingReturn ? shippingCost : null,
                situation_id: Number(situationId),
                status_id: selectedSituation?.status_id || 0,
                module_id: moduleId,
                module_code: 'RTU',
                total_refund_amount: totalRefundAmount,
                total_exchange_difference: totalExchangeDifference,
                return_products: allReturnProducts,
                payment_methods: await returnPayments.buildPaymentsPayload(),
                business_account_id: userProfile?.business_account_id || 0,
                branch_id: userProfile?.branch_id || 1,
                warehouse_id: userProfile?.warehouse_id || 1,
            };

            await returnsService.updateReturnFull(payload);

            toast({
                title: labels.updated,
                description: returnPayments.remainingNotice,
                variant: "success",
            });
            navigate('/returns');
        } catch (error: any) {
            console.error('Error updating return:', error);
            toastError(error, labels.updateError);
        } finally {
            setSaving(false);
        }
    };

    const isReadOnly = currentSituation?.code === 'PHY' || isCancelled;
    // Cantidades, documento y envío: fijos en las del franquiciado.
    const productsReadOnly = isReadOnly || isFranchiseReturn;

    return {
        loading,
        saving,
        isReadOnly,
        onlyPayments: isReceived && !isConsignment,
        productsReadOnly,
        isFranchiseReturn,
        franchiseCode,
        displayOrderId,
        parentReturnId,
        situations,
        documentTypes,
        returnTypes,
        selectedReturnType,
        returnTypeCode,
        orderSituationCode,
        orderSituationName,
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
        returnProducts,
        exchangeProducts,
        paymentMethods,
        businessAccounts,
        returnPayments,
        addReturnProduct,
        removeReturnProduct,
        updateReturnProductQuantity,
        addExchangeProduct,
        removeExchangeProduct,
        updateExchangeProduct,
        orderTotal,
        settlement,
        calculateReturnTotal,
        calculateExchangeTotal,
        calculateDifference,
        calculateTotals,
        handleSave,
    };
};
