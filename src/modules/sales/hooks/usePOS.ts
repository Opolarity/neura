// =============================================
// usePOS Hook
// Main logic for Point of Sale page
// =============================================

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  applyPriceRules,
  isFranchiseRow,
  ruleItemsForOrder,
  type GiftItem,
  type OrderDiscountRule,
  type PriceRuleItem,
  type RuleApplication,
} from "../rules/applyPriceRules";
import { applyShippingRule, type ShippingRule } from "../rules/shippingRule";
import { groupRuleApplications, lineRuleLabels, ruleSavingKey, ruleSavingsByVariation } from "../rules/ruleSavings";
import { clampPercent, resolveOrderDiscounts, withPercentDiscount } from "../utils/percentDiscount";
import {
  COUPON_PENDING_MESSAGE,
  couponErrorFromSave,
  couponRejectionReason,
  couponRemovedOnSaveMessage,
  normalizeCouponCode,
} from "../rules/coupon";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { measure } from "@/lib/rum";
import { useUserProfile } from "@/modules/auth";
import { useToast } from "@/hooks/use-toast";
import { usePOSSession } from "./usePOSSession";
import type {
  POSStep,
  POSConfiguration,
  POSCartItem,
  POSCustomerData,
  POSShippingData,
  POSPayment,
  CreatePOSOrderRequest,
  INITIAL_CUSTOMER_DATA,
  INITIAL_SHIPPING_DATA,
} from "../types/POS.types";
import type {
  OrderDiscount,
  SalesFormDataResponse,
  ShippingCost,
  PriceList,
  PaginatedProductVariation,
  PaginationMeta,
} from "../types";
import {
  adaptSalesFormData,
  adaptShippingCosts,
  adaptClientSearchResult,
  adaptClientContact,
  mergeClientPrefill,
  getIdInventoryTypeAdapter,
} from "../adapters";
import {
  fetchSalesFormData,
  fetchShippingCosts,
  searchClientByDocument,
  getClientProfile,
  lookupDocument,
  fetchSaleProducts,
  getIdInventoryTypeApi,
} from "../services";
import { getPriceListIsActiveTrue, getActivePaymentMethodsBySaleTypeId, getBusinessAccountIsActiveTrue } from "@/shared/services/service";
import { createPOSOrder } from "../services/POS.service";
import { getPOSSessionDetail } from "@/modules/pos/services/POSDetail.service";

import { filterShippingCostsByLocation } from "../utils";
import { findExactScanMatch } from "../utils/scan";
import { toastError } from "@/shared/utils/toastError";

// Initial state values
const DEFAULT_CUSTOMER: POSCustomerData = {
  documentTypeId: "",
  documentNumber: "",
  customerName: "",
  customerLastname: "",
  customerLastname2: "",
  email: "",
  phone: "",
  requiresShipping: false,
  isExistingClient: false,
};

const DEFAULT_SHIPPING: POSShippingData = {
  countryId: "",
  stateId: "",
  cityId: "",
  neighborhoodId: "",
  address: "",
  addressReference: "",
  receptionPerson: "",
  receptionPhone: "",
  shippingMethodId: "",
  shippingCost: 0,
};

const CUSTOMER_PREFILL_FIELDS = ["email", "phone"] as const;

const SHIPPING_PREFILL_FIELDS = [
  "countryId",
  "stateId",
  "cityId",
  "neighborhoodId",
  "address",
  "addressReference",
] as const;

type POSClientPrefill = Partial<
  Pick<POSCustomerData, (typeof CUSTOMER_PREFILL_FIELDS)[number]> &
    Pick<POSShippingData, (typeof SHIPPING_PREFILL_FIELDS)[number]>
>;

export const usePOS = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const POSSessionHook = usePOSSession();
  const { ensureProfile } = useUserProfile();

  // Step state
  const [currentStep, setCurrentStep] = useState<POSStep>(1);
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);
  const [createdOrderSaleTypeId, setCreatedOrderSaleTypeId] = useState<number | null>(null);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchingClient, setSearchingClient] = useState(false);
  const [productsLoading, setProductsLoading] = useState(false);

  // Configuration (Step 1)
  const [configuration, setConfiguration] = useState<POSConfiguration | null>(
    null
  );
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);
  const [userWarehouseId, setUserWarehouseId] = useState<number | null>(null);
  const [userWarehouseName, setUserWarehouseName] = useState<string>("");

  // Form data (dropdown options)
  const [formData, setFormData] = useState<SalesFormDataResponse | null>(null);
  const [allShippingCosts, setAllShippingCosts] = useState<ShippingCost[]>([]);
  const [filteredPaymentMethods, setFilteredPaymentMethods] = useState<import("../types").PaymentMethod[]>([]);
  const [businessAccounts, setBusinessAccounts] = useState<Array<{ id: number; name: string; bank: string }>>([]);
  const [sessionSaleTypeId, setSessionSaleTypeId] = useState<number | null>(null);

  // Products (Step 2)
  const [cart, setCart] = useState<POSCartItem[]>([]);
  const [orderDiscounts, setOrderDiscounts] = useState<OrderDiscount[]>([]);
  const [paginatedProducts, setPaginatedProducts] = useState<
    PaginatedProductVariation[]
  >([]);
  const [productPage, setProductPage] = useState(1);
  const [productPagination, setProductPagination] = useState<PaginationMeta>({
    page: 1,
    size: 10,
    total: 0,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStockTypeId, setSelectedStockTypeId] = useState<string>("");
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Gifts (from price rules)
  const [cartGifts, setCartGifts] = useState<GiftItem[]>([]);

  // T-358: reglas que el motor aplicó y sus filas de descuento. Se guardan en la venta
  // como order_discounts con el código de la regla, igual que en crear venta. Las reglas
  // por línea traen monto 0 (el descuento ya está en el precio); las de subtotal y los
  // recargos traen monto con signo y sí mueven el total.
  const [appliedRules, setAppliedRules] = useState<{ message: string; rule_name: string }[]>([]);
  const [ruleDiscounts, setRuleDiscounts] = useState<OrderDiscountRule[]>([]);
  // T-360: regla de envío del motor; ajusta el costo del método elegido.
  const [shippingRule, setShippingRule] = useState<ShippingRule | null>(null);
  // T-1158: unidades y descuento de cada regla de la última corrida del motor,
  // para guardarlos con la venta (reporte de reglas de precios).
  const [ruleItems, setRuleItems] = useState<PriceRuleItem[]>([]);
  // ...y cada vez que se aplicó cada regla, solo para listarlas en el resumen.
  const [ruleApplicationRows, setRuleApplicationRows] = useState<RuleApplication[]>([]);
  // T-340: cupón aplicado (código que viaja al motor), id que el motor devolvió
  // para registrar el uso y motivo del último rechazo. Un cupón rechazado no queda
  // aplicado: se suelta el código y el motivo se muestra hasta aplicar otro o
  // editar el campo.
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [couponDiscountId, setCouponDiscountId] = useState<number | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  // Corrida vigente del motor: una respuesta vieja no pisa a la última.
  const rulesRunRef = useRef(0);

  // Customer (Step 3)
  const [customer, setCustomer] = useState<POSCustomerData>(DEFAULT_CUSTOMER);
  const [clientFound, setClientFound] = useState<boolean | null>(null);
  const [isAnonymousPurchase, setIsAnonymousPurchase] = useState(false);
  const [customerUserId, setCustomerUserId] = useState<string | null>(null);
  const [customerAccountId, setCustomerAccountId] = useState<number | null>(null);
  const clientPrefillRef = useRef<POSClientPrefill>({});

  // Shipping (Step 4)
  const [shipping, setShipping] = useState<POSShippingData>(DEFAULT_SHIPPING);

  // Payments (Step 5)
  const [payments, setPayments] = useState<POSPayment[]>([]);
  const [currentPayment, setCurrentPayment] = useState<POSPayment>({
    id: crypto.randomUUID(),
    paymentMethodId: "",
    amount: 0,
    confirmationCode: "",
  });

  // Change entries (vuelto)
  const [changeEntries, setChangeEntries] = useState<POSPayment[]>([]);
  const [currentChangeEntry, setCurrentChangeEntry] = useState<POSPayment>({
    id: crypto.randomUUID(),
    paymentMethodId: "",
    amount: 0,
    confirmationCode: "",
  });

  // =============================================
  // INITIALIZATION
  // =============================================

  useEffect(() => {
    loadInitialData();
  }, []);

  // Debounced product search
  useEffect(() => {
    if (!configuration?.warehouseId) return;

    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }
    searchDebounceRef.current = setTimeout(() => {
      setProductPage(1);
      loadProducts(
        1,
        searchQuery,
        selectedStockTypeId ? parseInt(selectedStockTypeId) : undefined,
        configuration.warehouseId
      );
    }, 300);

    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, [searchQuery, selectedStockTypeId, configuration?.warehouseId]);

  // Apply price rules whenever cart changes
  useEffect(() => {
    const runId = ++rulesRunRef.current;
    const regularItems = cart.filter(item => !item.isGift);

    if (regularItems.length === 0 || !configuration?.priceListId) {
      if (cart.some(i => i.isGift)) setCart(regularItems);
      setCartGifts([]);
      setAppliedRules([]);
      setRuleDiscounts([]);
      setShippingRule(null);
      setRuleItems([]);
      setRuleApplicationRows([]);
      // Sin carrito no hay nada que validar: el código se conserva y se vuelve a
      // validar al agregar productos.
      setCouponDiscountId(null);
      return;
    }

    const run = async () => {
      const {
        items: updated,
        gifts,
        appliedRules: rules,
        discounts,
        shippingRule: rule,
        couponDiscountId: couponId,
        couponError: couponErr,
        ruleItems: engineRuleItems,
        ruleApplications: engineRuleApplications,
        failed,
      } = await applyPriceRules(
        regularItems,
        configuration.priceListId,
        customerUserId,
        customerAccountId,
        null,
        couponCode
      );

      // El carrito o el cupón cambiaron mientras tanto: manda la corrida nueva.
      if (runId !== rulesRunRef.current) return;

      if (couponCode) {
        const rejection = couponRejectionReason({ couponDiscountId: couponId, couponError: couponErr, failed });
        if (rejection) {
          // Rechazado (expirado, inexistente, sin cumplir condiciones, ya no aplica
          // tras cambiar el carrito o el motor no respondió): se suelta el código,
          // con lo que el motor vuelve a correr sin él y recalcula precios, reglas
          // y total. El motivo queda visible; esa corrida sin cupón no lo borra.
          setCouponCode(null);
          setCouponDiscountId(null);
          setCouponError(rejection);
        } else {
          setCouponDiscountId(couponId);
        }
      } else {
        setCouponDiscountId(null);
      }

      // Solo los mensajes de las reglas que de verdad aplicaron: el motor devuelve en
      // `discounts` únicamente esas (T-1158).
      const effectiveRules = new Set(discounts.map((d) => ruleSavingKey(d.name)));
      setAppliedRules(
        rules
          .filter((r) => effectiveRules.has(ruleSavingKey(r.rule_name)))
          .map((r) => ({ message: r.message, rule_name: r.rule_name })),
      );
      setShippingRule(rule);
      setRuleItems(engineRuleItems);
      setRuleApplicationRows(engineRuleApplications);
      // Quedan exactamente las filas de esta respuesta: una regla que el motor deja de
      // devolver (p. ej. el % del cupón retirado) se cae y el total se recalcula sin ella.
      setRuleDiscounts(
        discounts
          .filter((d) => !isFranchiseRow(d.code))
          .map((d) => ({ name: d.name, code: d.code, discount_amount: d.amount })),
      );

      const defaultStockTypeId = regularItems[0]?.stockTypeId ?? parseInt(selectedStockTypeId) ?? 1;
      const defaultStockTypeName = regularItems[0]?.stockTypeName ?? "";

      const giftCartItems: POSCartItem[] = gifts.map(gift => ({
        variationId: gift.variationId,
        productName: gift.productName,
        variationName: "",
        sku: gift.sku,
        quantity: gift.quantity,
        price: 0,
        originalPrice: 0,
        discountAmount: 0,
        stockTypeId: defaultStockTypeId,
        stockTypeName: defaultStockTypeName,
        maxStock: 999,
        imageUrl: null,
        isGift: true,
      }));

      setCartGifts(gifts);

      const pricesChanged = updated.some((u, i) => u.price !== regularItems[i].price);
      const currentGiftIds = cart.filter(i => i.isGift).map(i => i.variationId).join(",");
      const newGiftIds = giftCartItems.map(i => i.variationId).join(",");
      const giftsChanged = currentGiftIds !== newGiftIds;

      if (pricesChanged || giftsChanged) {
        // S-379: un descuento en % se recalcula con el precio nuevo de la línea.
        setCart([...updated.map(withPercentDiscount), ...giftCartItems]);
      }
    };
    run();
  }, [cart, configuration?.priceListId, customerUserId, customerAccountId, couponCode]);

  const loadInitialData = async () => {
    try {
      setLoading(true);

      // Load all data in parallel
      const [salesFormData, priceListsData, shippingCostsData, stockTypeData] =
        await Promise.all([
          fetchSalesFormData(),
          getPriceListIsActiveTrue(),
          fetchShippingCosts(),
          getIdInventoryTypeApi(),
        ]);

      setFormData(adaptSalesFormData(salesFormData));
      setPriceLists(priceListsData);
      setAllShippingCosts(adaptShippingCosts(shippingCostsData || []));
      setSelectedStockTypeId(
        getIdInventoryTypeAdapter(stockTypeData).toString()
      );

      // Load user warehouse
      await loadUserWarehouse();
    } catch (error) {
      console.error("Error loading initial data:", error);
      toastError(error, "No se pudieron cargar los datos del formulario");
    } finally {
      setLoading(false);
    }
  };

  const loadUserWarehouse = async () => {
    const profile = await ensureProfile();
    if (!profile?.warehouse_id) return;

    setUserWarehouseId(profile.warehouse_id);
    setUserWarehouseName(profile.warehouses?.name ?? "");
  };

  // Load filtered payment methods based on session's sale_type_id
  useEffect(() => {
    const loadFilteredPaymentMethods = async () => {

      if (!POSSessionHook.session?.businessAccountId) return;

      // Find the sale type linked to this business account (POS sale type)
      const { data: saleType } = await supabase
        .from("sale_types")
        .select("id")
        .eq("business_acount_id", POSSessionHook.session.businessAccountId)
        .eq("pos_sale_type", true)
        .eq("is_active", true)
        .maybeSingle();

      if (saleType?.id) {
        setSessionSaleTypeId(saleType.id);
        const methods = await getActivePaymentMethodsBySaleTypeId(saleType.id);
        setFilteredPaymentMethods(methods.map(m => ({
          id: m.id,
          name: m.name,
          businessAccountId: m.business_account_id,
          code: m.code,
        })));
      }

      // Load business accounts for manual selection
      const accounts = await getBusinessAccountIsActiveTrue();
      setBusinessAccounts(accounts.map(a => ({ id: a.id, name: a.name, bank: a.bank })));
    };

    loadFilteredPaymentMethods();
  }, [POSSessionHook.session?.saleTypeId]);

  const loadProducts = async (
    page: number,
    search: string,
    stockTypeId?: number,
    warehouseId?: number
  ) => {
    if (!warehouseId) return;

    try {
      setProductsLoading(true);
      const result = await fetchSaleProducts({
        page,
        size: 10,
        search: search || undefined,
        stockTypeId,
        warehouseId,
      });
      setPaginatedProducts(result.data || []);
      setProductPagination(result.page);
    } catch (error) {
      console.error("Error loading products:", error);
    } finally {
      setProductsLoading(false);
    }
  };

  // =============================================
  // STEP NAVIGATION
  // =============================================

  const canProceedToStep = useCallback(
    (step: POSStep): boolean => {
      switch (step) {
        case 2: // Need configuration
          return !!configuration?.priceListId && !!configuration?.warehouseId;
        case 3: // Need customer data (or anonymous purchase)
          return (
            isAnonymousPurchase || (
              !!customer.documentTypeId &&
              !!customer.documentNumber &&
              !!customer.customerName
            )
          );
        case 4: // Need products in cart
          return cart.length > 0;
        case 5: // If requires shipping, need shipping data
          if (customer.requiresShipping) {
            return (
              !!shipping.shippingMethodId &&
              !!shipping.countryId &&
              !!shipping.stateId &&
              !!shipping.cityId &&
              !!shipping.address
            );
          }
          return cart.length > 0;
        case 6: // Only after order is created
          return !!createdOrderId;
        default:
          return false;
      }
    },
    [configuration, cart, customer, shipping, isAnonymousPurchase, createdOrderId]
  );

  const nextStep = useCallback(() => {
    if (currentStep < 6 && canProceedToStep((currentStep + 1) as POSStep)) {
      // Skip shipping step if not required
      if (currentStep === 3 && !customer.requiresShipping) {
        setCurrentStep(5);
      } else {
        setCurrentStep((prev) => (prev + 1) as POSStep);
      }
    }
  }, [currentStep, canProceedToStep, customer.requiresShipping]);

  const prevStep = useCallback(() => {
    // Can't go back from invoicing step (order already created)
    if (currentStep === 6) return;
    if (currentStep > 1) {
      // Skip shipping step going back if not required
      if (currentStep === 5 && !customer.requiresShipping) {
        setCurrentStep(3);
      } else {
        setCurrentStep((prev) => (prev - 1) as POSStep);
      }
    }
  }, [currentStep, customer.requiresShipping]);

  const goToStep = useCallback(
    (step: POSStep) => {
      // Can't navigate away from invoicing step
      if (currentStep === 6) return;
      if (step <= currentStep || canProceedToStep(step)) {
        // Handle shipping step skip
        if (step === 4 && !customer.requiresShipping) {
          return;
        }
        setCurrentStep(step);
      }
    },
    [currentStep, canProceedToStep, customer.requiresShipping]
  );

  // =============================================
  // CONFIGURATION (STEP 1)
  // =============================================

  const confirmConfiguration = useCallback(
    (priceListId: string) => {
      if (!userWarehouseId || !userWarehouseName) {
        toast({
          title: "Error",
          description: "No tiene un almacen asignado",
          variant: "destructive",
        });
        return;
      }
      setConfiguration({
        priceListId,
        warehouseId: userWarehouseId,
        warehouseName: userWarehouseName,
      });

      // Load products with configuration
      loadProducts(
        1,
        "",
        selectedStockTypeId ? parseInt(selectedStockTypeId) : undefined,
        userWarehouseId
      );

      setCurrentStep(2);
    },
    [userWarehouseId, userWarehouseName, selectedStockTypeId, toast]
  );

  // =============================================
  // CART MANAGEMENT (STEP 2)
  // =============================================

  const addToCart = useCallback(
    (product: PaginatedProductVariation): boolean => {
      if (!selectedStockTypeId || !configuration) {
        return false;
      }

      // Check if already in cart
      const existingIndex = cart.findIndex(
        (item) =>
          item.variationId === product.variationId &&
          item.stockTypeId === parseInt(selectedStockTypeId)
      );

      if (existingIndex !== -1) {
        // Increment quantity instead
        setCart((prev) => {
          const updated = [...prev];
          const item = updated[existingIndex];
          if (item.quantity < item.maxStock) {
            updated[existingIndex] = { ...item, quantity: item.quantity + 1 };
          }
          return updated;
        });
        return true;
      }

      // Validate stock
      if ((product.stock || 0) <= 0) {
        toast({
          title: "Sin stock",
          description: "Este producto no tiene stock disponible",
          variant: "destructive",
        });
        return false;
      }

      // Get price from selected price list
      const priceListId = parseInt(configuration.priceListId);
      const priceEntry = product.prices.find(
        (p) => p.price_list_id === priceListId
      );
      const price = priceEntry?.sale_price || priceEntry?.price || 0;

      const newItem: POSCartItem = {
        variationId: product.variationId,
        productId: product.productId,
        productName: product.productTitle,
        variationName:
          product.terms.map((t) => t.name).join(" / ") || product.sku,
        sku: product.sku,
        quantity: 1,
        price,
        originalPrice: price,
        discountAmount: 0,
        stockTypeId: parseInt(selectedStockTypeId),
        stockTypeName:
          formData?.stockTypes?.find(
            (st) => st.id === parseInt(selectedStockTypeId)
          )?.name || "",
        maxStock: product.stock || 0,
        imageUrl: product.imageUrl || null,
      };

      setCart((prev) => [...prev, newItem]);
      return true;
    },
    [selectedStockTypeId, configuration, cart, formData, toast]
  );

  const handleScan = useCallback(
    async (code: string) => {
      const q = code.trim();
      if (!q || !configuration?.warehouseId) return;

      try {
        setProductsLoading(true);
        const result = await fetchSaleProducts({
          page: 1,
          size: 10,
          search: q,
          stockTypeId: selectedStockTypeId
            ? parseInt(selectedStockTypeId)
            : undefined,
          warehouseId: configuration.warehouseId,
        });
        const products = result.data || [];
        const match = findExactScanMatch(q, products);

        if (match) {
          const added = addToCart(match);
          if (added) {
            toast({
              title: "Producto agregado",
              description: match.productTitle,
              variant: "success",
            });
          }
        }

        // Siempre se muestra la lista filtrada (búsqueda normal), haya o no
        // coincidencia exacta, para no vaciar la tabla al agregar por escaneo.
        setSearchQuery(q);
        setPaginatedProducts(products);
        setProductPagination(result.page);
      } catch (error) {
        console.error("Error scanning product:", error);
      } finally {
        setProductsLoading(false);
      }
    },
    [configuration?.warehouseId, selectedStockTypeId, addToCart, toast]
  );

  const updateCartItem = useCallback(
    (index: number, field: keyof POSCartItem, value: number | string | null) => {
      setCart((prev) => {
        const updated = [...prev];
        const item = updated[index];

        if (field === "quantity") {
          updated[index] = {
            ...item,
            quantity: Math.min(Math.max(1, value as number), item.maxStock),
          };
        } else if (field === "discountAmount") {
          updated[index] = { ...item, discountAmount: value as number, discountPercent: null };
        } else if (field === "discountPercent") {
          // S-379: null vuelve a soles y conserva el monto ya calculado.
          updated[index] =
            value === null
              ? { ...item, discountPercent: null }
              : withPercentDiscount({ ...item, discountPercent: clampPercent(value as number) });
        }

        return updated;
      });
    },
    []
  );

  const removeFromCart = useCallback((index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setCouponCode(null);
    setCouponDiscountId(null);
    setCouponError(null);
  }, []);

  // =============================================
  // CUSTOMER (STEP 3)
  // =============================================

  const updateCustomer = useCallback(
    (field: keyof POSCustomerData, value: string | boolean) => {
      // Si el cajero ingresa documento despues de pulsar "Venta anonima",
      // salimos del modo anonimo: de lo contrario submitOrder descarta el
      // documento y la orden se guarda con document_type 0 (state_code '-'),
      // lo que impide emitir Factura en SUNAT.
      if (field === "documentTypeId" || field === "documentNumber") {
        if (value) setIsAnonymousPurchase(false);
      }
      setCustomer((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const applyClientPrefill = useCallback((values: POSClientPrefill) => {
    const previous = clientPrefillRef.current;
    clientPrefillRef.current = values;
    setCustomer((prev) =>
      mergeClientPrefill(prev, CUSTOMER_PREFILL_FIELDS, values, previous),
    );
    setShipping((prev) => {
      const next = mergeClientPrefill(
        prev,
        SHIPPING_PREFILL_FIELDS,
        values,
        previous,
      );
      return next.neighborhoodId === prev.neighborhoodId
        ? next
        : { ...next, shippingMethodId: "", shippingCost: 0 };
    });
  }, []);

  const searchClient = useCallback(async () => {
    if (!customer.documentTypeId || !customer.documentNumber) return;

    setSearchingClient(true);
    setClientFound(null);

    try {
      // First check in accounts table
      const data = await searchClientByDocument(
        parseInt(customer.documentTypeId),
        customer.documentNumber
      );
      const client = adaptClientSearchResult(data);

      if (client) {
        setClientFound(true);
        setCustomer((prev) => ({
          ...prev,
          customerName: client.name,
          customerLastname: client.lastName,
          customerLastname2: client.lastName2 || "",
          isExistingClient: true,
        }));
        // Obtener UID y datos de contacto del cliente desde profiles
        const profileData = await getClientProfile(client.id);
        setCustomerUserId(profileData?.UID ?? null);
        setCustomerAccountId(client.id);
        applyClientPrefill({
          email: client.email ?? "",
          ...adaptClientContact(profileData),
        });
        return;
      }

      applyClientPrefill({});

      // Try external lookup for DNI/RUC
      const docType = formData?.documentTypes.find(
        (dt) => dt.id.toString() === customer.documentTypeId
      );

      if (docType?.code === "DNI" || docType?.code === "RUC") {
        const lookupResult = await lookupDocument(
          docType.code,
          customer.documentNumber
        );

        if (lookupResult?.found) {
          setClientFound(true);
          setCustomer((prev) => ({
            ...prev,
            customerName:
              docType.code === "RUC"
                ? lookupResult.razonSocial || ""
                : lookupResult.nombres || "",
            customerLastname:
              docType.code === "RUC"
                ? ""
                : lookupResult.apellidoPaterno || "",
            customerLastname2:
              docType.code === "RUC"
                ? ""
                : lookupResult.apellidoMaterno || "",
            isExistingClient: false,
          }));
          return;
        }
      }

      setClientFound(false);
      setCustomerUserId(null);
      setCustomerAccountId(null);
    } catch (error) {
      console.error("Error searching client:", error);
      setClientFound(false);
      setCustomerUserId(null);
      setCustomerAccountId(null);
    } finally {
      setSearchingClient(false);
    }
  }, [customer.documentTypeId, customer.documentNumber, formData, applyClientPrefill]);

  // =============================================
  // ANONYMOUS PURCHASE
  // =============================================

  const handleAnonymousPurchase = useCallback(async () => {
    let anonymousName = "No especificado";
    try {
      const { data: anonAccount } = await supabase
        .from("accounts")
        .select("name, middle_name, last_name, last_name2")
        .eq("document_type_id", 0)
        .eq("document_number", " ")
        .single();
      if (anonAccount) {
        anonymousName = [anonAccount.name, anonAccount.middle_name, anonAccount.last_name, anonAccount.last_name2].filter(Boolean).join(" ");
      }
    } catch (e) {
      console.error("Error fetching anonymous account:", e);
    }

    setCustomer((prev) => ({
      ...prev,
      documentTypeId: "",
      documentNumber: "",
      customerName: anonymousName,
      customerLastname: "",
      customerLastname2: "",
      isExistingClient: true,
    }));
    setIsAnonymousPurchase(true);
    setClientFound(false);
    setCustomerUserId(null);
    setCustomerAccountId(null);
    applyClientPrefill({});

    // Advance to products step
    setCurrentStep(3);
  }, [applyClientPrefill]);

  // =============================================
  // SHIPPING (STEP 4)
  // =============================================

  const updateShipping = useCallback(
    (field: keyof POSShippingData, value: string | number) => {
      setShipping((prev) => {
        const updated = { ...prev, [field]: value };

        // Reset child fields when parent changes
        if (field === "countryId") {
          updated.stateId = "";
          updated.cityId = "";
          updated.neighborhoodId = "";
          updated.shippingMethodId = "";
          updated.shippingCost = 0;
        }
        if (field === "stateId") {
          updated.cityId = "";
          updated.neighborhoodId = "";
          updated.shippingMethodId = "";
          updated.shippingCost = 0;
        }
        if (field === "cityId") {
          updated.neighborhoodId = "";
          updated.shippingMethodId = "";
          updated.shippingCost = 0;
        }
        if (field === "neighborhoodId") {
          updated.shippingMethodId = "";
          updated.shippingCost = 0;
        }

        return updated;
      });
    },
    []
  );

  // Computed shipping costs based on selected location
  const availableShippingCosts = useMemo(() => {
    if (
      !shipping.countryId ||
      !shipping.stateId ||
      !shipping.cityId ||
      !shipping.neighborhoodId
    ) {
      return [];
    }
    return filterShippingCostsByLocation(
      allShippingCosts,
      Number(shipping.countryId),
      Number(shipping.stateId),
      Number(shipping.cityId),
      Number(shipping.neighborhoodId)
    );
  }, [allShippingCosts, shipping]);

  // =============================================
  // PAYMENTS (STEP 5)
  // =============================================

  const addPayment = useCallback(() => {
    if (!currentPayment.paymentMethodId || currentPayment.amount <= 0) {
      toast({
        title: "Error",
        description: "Seleccione metodo de pago y monto",
        variant: "destructive",
      });
      return;
    }

    // Find the selected method in filtered payment methods (POS-specific)
    const selectedMethod = filteredPaymentMethods.find(
      (pm) => pm.id.toString() === currentPayment.paymentMethodId
    );

    // Determine businessAccountId based on 3 rules
    let finalBusinessAccountId: string | undefined;

    if (selectedMethod) {
      const methodBaId = selectedMethod.businessAccountId;
      if (selectedMethod.code === "CASH") {
        // Rule 3: Cash → use session's business account
        finalBusinessAccountId = POSSessionHook.session?.businessAccountId?.toString();
      } else if (methodBaId && methodBaId !== 0) {
        // Rule 1: Has a linked account → use it
        finalBusinessAccountId = methodBaId.toString();
      } else {
        // Rule 2: No linked account, not cash → user must select manually
        if (!currentPayment.businessAccountId) {
          toast({
            title: "Error",
            description: "Seleccione una cuenta de destino",
            variant: "destructive",
          });
          return;
        }
        finalBusinessAccountId = currentPayment.businessAccountId;
      }
    }

    setPayments((prev) => [
      ...prev,
      {
        ...currentPayment,
        id: crypto.randomUUID(),
        paymentMethodName: selectedMethod?.name,
        businessAccountId: finalBusinessAccountId,
      },
    ]);
    setCurrentPayment({
      id: crypto.randomUUID(),
      paymentMethodId: "",
      amount: 0,
      confirmationCode: "",
    });
  }, [currentPayment, filteredPaymentMethods, POSSessionHook.session, toast]);

  const removePayment = useCallback((id: string) => {
    setPayments((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const updateCurrentPayment = useCallback(
    (field: keyof POSPayment, value: string | number) => {
      setCurrentPayment((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  // =============================================
  // COMPUTED VALUES (before change entries so changeAmount is available)
  // =============================================

  // Subtotal neto: el descuento por unidad ya viene aplicado, igual que en
  // calculateSubtotal de creación de venta.
  const subtotal = useMemo(() => {
    return cart.reduce(
      (sum, item) => sum + item.quantity * (item.price - item.discountAmount),
      0
    );
  }, [cart]);

  // S-379: los ajustes manuales en % se convierten a S/ sobre el subtotal neto.
  const resolvedOrderDiscounts = useMemo(
    () => resolveOrderDiscounts(orderDiscounts, subtotal),
    [orderDiscounts, subtotal],
  );

  // Ajustes de la orden (manuales + reglas del motor), con signo: negativo resta del
  // total y positivo suma. Misma convención que useCreateSale y que el recálculo del
  // backend (total = Σ líneas + Σ order_discounts.discount_amount + envío).
  const discountAmount = useMemo(() => {
    return (
      resolvedOrderDiscounts.reduce((sum, d) => sum + d.amount, 0) +
      ruleDiscounts.reduce((sum, r) => sum + r.discount_amount, 0)
    );
  }, [resolvedOrderDiscounts, ruleDiscounts]);

  const productDiscountAmount = useMemo(() => {
    return cart.reduce(
      (sum, item) => sum + item.discountAmount * item.quantity,
      0
    );
  }, [cart]);

  // shipping.shippingCost es el costo del método; el que se cobra pasa por la regla.
  const shippingCostValue = customer.requiresShipping
    ? applyShippingRule(shipping.shippingCost, shippingRule)
    : 0;

  // T-1158: filas del motor tal como se guardan con la venta; el ahorro del envío es el
  // costo del método menos lo cobrado.
  const priceRuleItems = useMemo(
    () =>
      ruleItemsForOrder(
        ruleItems,
        customer.requiresShipping ? shipping.shippingCost : null,
        shippingCostValue,
      ),
    [ruleItems, customer.requiresShipping, shipping.shippingCost, shippingCostValue],
  );
  // Cada vez que se aplicó cada regla y lo que ahorró cada variación, para mostrarlo (ya
  // está dentro de los precios).
  const ruleApplications = useMemo(
    () => groupRuleApplications(ruleApplicationRows, priceRuleItems),
    [ruleApplicationRows, priceRuleItems],
  );
  const variationRuleSavings = useMemo(() => ruleSavingsByVariation(ruleItems, cart), [ruleItems, cart]);
  const cartRuleLabels = useMemo(() => lineRuleLabels(ruleItems, cart), [ruleItems, cart]);

  const total = useMemo(() => {
    return subtotal + discountAmount + shippingCostValue;
  }, [subtotal, discountAmount, shippingCostValue]);

  const totalPaid = useMemo(() => {
    return payments.reduce((sum, p) => sum + p.amount, 0);
  }, [payments]);

  const changeAmount = useMemo(() => {
    return Math.max(0, totalPaid - total);
  }, [totalPaid, total]);

  const changeEntriesTotal = useMemo(() => {
    return changeEntries.reduce((sum, e) => sum + e.amount, 0);
  }, [changeEntries]);

  const netPayment = useMemo(() => {
    return totalPaid - changeEntriesTotal;
  }, [totalPaid, changeEntriesTotal]);

  const canFinalize = useMemo(() => {
    return (
      cart.length > 0 &&
      POSSessionHook.hasActiveSession &&
      Math.round(netPayment * 100) === Math.round(total * 100)
    );
  }, [netPayment, total, cart, POSSessionHook.hasActiveSession]);

  // =============================================
  // CHANGE ENTRIES (VUELTO)
  // =============================================

  const addChangeEntry = useCallback(() => {
    if (!currentChangeEntry.paymentMethodId || currentChangeEntry.amount <= 0) {
      toast({
        title: "Error",
        description: "Seleccione método de pago y monto para el vuelto",
        variant: "destructive",
      });
      return;
    }

    // Determine businessAccountId using same 3 rules as payments
    const selectedMethod = filteredPaymentMethods.find(
      (pm) => pm.id.toString() === currentChangeEntry.paymentMethodId
    );

    let finalBusinessAccountId: string | undefined;
    if (selectedMethod) {
      const methodBaId = selectedMethod.businessAccountId;
      if (selectedMethod.code === "CASH") {
        finalBusinessAccountId = POSSessionHook.session?.businessAccountId?.toString();
      } else if (methodBaId && methodBaId !== 0) {
        finalBusinessAccountId = methodBaId.toString();
      } else {
        if (!currentChangeEntry.businessAccountId) {
          toast({
            title: "Error",
            description: "Seleccione una cuenta de origen para el vuelto",
            variant: "destructive",
          });
          return;
        }
        finalBusinessAccountId = currentChangeEntry.businessAccountId;
      }
    }

    // Validate total change entries don't exceed calculated change
    const existingChangeTotal = changeEntries.reduce(
      (acc, entry) => acc + entry.amount, 0
    );
    if (Math.round((existingChangeTotal + currentChangeEntry.amount) * 100) > Math.round(changeAmount * 100)) {
      toast({
        title: "Monto excedido",
        description: "El vuelto total no puede superar el vuelto calculado",
        variant: "destructive",
      });
      return;
    }

    setChangeEntries((prev) => [
      ...prev,
      {
        ...currentChangeEntry,
        id: crypto.randomUUID(),
        paymentMethodName: selectedMethod?.name,
        businessAccountId: finalBusinessAccountId,
      },
    ]);
    setCurrentChangeEntry({
      id: crypto.randomUUID(),
      paymentMethodId: "",
      amount: 0,
      confirmationCode: "",
    });
  }, [currentChangeEntry, filteredPaymentMethods, POSSessionHook.session, changeEntries, changeAmount, toast]);

  const removeChangeEntry = useCallback((id: string) => {
    setChangeEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const updateCurrentChangeEntry = useCallback(
    (field: keyof POSPayment, value: string | number) => {
      setCurrentChangeEntry((prev) => ({ ...prev, [field]: value }));
    },
    []
  );


  // =============================================
  // SUBMIT ORDER
  // =============================================

  const submitOrder = useCallback(async () => {
    if (!canFinalize || !configuration || !POSSessionHook.session) {
      toast({
        title: "Error",
        description: "No se puede finalizar la venta",
        variant: "destructive",
      });
      return null;
    }

    // Cupón aplicado que el motor aún no confirmó: guardar ahora lo dejaría sin
    // registrar su uso.
    if (couponCode && !couponDiscountId) {
      toast({
        title: "Error",
        description: COUPON_PENDING_MESSAGE,
        variant: "destructive",
      });
      return null;
    }

    setSaving(true);
    try {
      // RUM: se mide la operacion completa (varias llamadas)
      return await measure("pos_venta", async () => {
      // Get "Completado" or first available situation
      // POS orders are always created with "Entregado" situation (id: 20)
      const situationId = 20;

      // Use the sale type from the POS session
      const saleTypeId = sessionSaleTypeId?.toString() || "1";

      // Red de seguridad: solo tratamos la venta como anonima si ademas no hay
      // documento cargado. Evita perder el documento del cliente si el flag
      // quedo activo desde el boton "Venta anonima".
      const isAnon =
        isAnonymousPurchase &&
        !customer.documentTypeId &&
        !customer.documentNumber;

      const orderData: CreatePOSOrderRequest = {
        priceListId: configuration.priceListId,
        documentType: isAnon ? "0" : customer.documentTypeId,
        documentNumber: isAnon ? " " : customer.documentNumber,
        customerName: customer.customerName,
        customerLastname: isAnon ? null : customer.customerLastname,
        customerLastname2: isAnon ? null : (customer.customerLastname2 || null),
        email: customer.email || null,
        phone: customer.phone || null,
        isExistingClient: isAnon ? true : customer.isExistingClient,
        withShipping: customer.requiresShipping,
        shippingMethod: customer.requiresShipping
          ? shipping.shippingMethodId
          : null,
        shippingCost: customer.requiresShipping ? shippingCostValue : null,
        countryId: customer.requiresShipping ? shipping.countryId : null,
        stateId: customer.requiresShipping ? shipping.stateId : null,
        cityId: customer.requiresShipping ? shipping.cityId : null,
        neighborhoodId: customer.requiresShipping
          ? shipping.neighborhoodId
          : null,
        address: customer.requiresShipping ? shipping.address : null,
        addressReference: customer.requiresShipping
          ? shipping.addressReference
          : null,
        receptionPerson: customer.requiresShipping
          ? shipping.receptionPerson
          : null,
        receptionPhone: customer.requiresShipping
          ? shipping.receptionPhone
          : null,
        products: cart.map((item) => ({
          variationId: item.variationId,
          quantity: item.quantity,
          price: item.price,
          discountAmount: item.discountAmount,
          stockTypeId: item.stockTypeId,
        })),
        payments: payments.map((p) => ({
          paymentMethodId: parseInt(p.paymentMethodId),
          amount: p.amount,
          confirmationCode: p.confirmationCode || null,
          businessAccountId: p.businessAccountId ? parseInt(p.businessAccountId) : null,
        })),
        changeEntries: changeEntries.map((e) => ({
          paymentMethodId: parseInt(e.paymentMethodId),
          amount: e.amount,
          businessAccountId: e.businessAccountId ? parseInt(e.businessAccountId) : null,
        })),
        subtotal,
        discount: discountAmount,
        total,
        change: changeAmount,
        initialSituationId: situationId,
        saleType: saleTypeId,
        couponDiscountId: couponCode ? couponDiscountId : null,
        discounts: [
          // Ajustes manuales y reglas del motor. Sin fila resumen PRO: el descuento por
          // producto ya se guarda por unidad en order_products.product_discount, y
          // registrarlo además lo sumaba de vuelta en el recálculo del backend.
          ...resolvedOrderDiscounts.map((d) => ({ name: d.name, discount_amount: d.amount, code: d.code || "CUSTOM" })),
          ...ruleDiscounts.map((r) => ({ name: r.name, discount_amount: r.discount_amount, code: r.code })),
        ],
        // T-1158: lo que vendió y descontó cada regla, para el reporte.
        priceRuleItems,
      };

      const result = await createPOSOrder(orderData);

      // Vincular orden con sesión POS
      if (result.order?.id && POSSessionHook.session?.id) {
        const { error: linkError } = await supabase
          .from("pos_session_orders")
          .insert({
            pos_session_id: POSSessionHook.session.id,
            order_id: result.order.id,
          });

        if (linkError) {
          console.error("Error linking order to POS session:", linkError);
        }
      }

      // Resolve the sale type id used
      const resolvedSaleTypeId = sessionSaleTypeId || 1;

      toast({
        title: "Venta completada",
        description: `Pedido #${result.order.id} creado exitosamente`,
        variant: "success",
      });

      // Move to invoicing step instead of resetting
      setCreatedOrderId(result.order.id);
      setCreatedOrderSaleTypeId(resolvedSaleTypeId);
      setCurrentStep(6);

      return result;
      });
    } catch (error: unknown) {
      console.error("Error creating order:", error);
      const couponReason = couponErrorFromSave(error);
      if (couponReason) {
        // create-order no creó la venta porque el cupón ya no se puede usar. Se
        // retira (el motor recalcula sin él) y la venta sigue en pantalla.
        setCouponCode(null);
        setCouponDiscountId(null);
        setCouponError(couponReason);
        toast({
          title: "Cupón retirado",
          description: couponRemovedOnSaveMessage(couponReason),
          variant: "destructive",
        });
        return null;
      }
      const errorMessage =
        error instanceof Error ? error.message : "No se pudo crear la venta";
      toastError(error, errorMessage);
      return null;
    } finally {
      setSaving(false);
    }
  }, [
    canFinalize,
    configuration,
    POSSessionHook.session,
    customer,
    isAnonymousPurchase,
    shipping,
    cart,
    payments,
    changeEntries,
    changeAmount,
    subtotal,
    discountAmount,
    total,
    formData,
    resolvedOrderDiscounts,
    ruleDiscounts,
    priceRuleItems,
    shippingCostValue,
    couponCode,
    couponDiscountId,
    toast,
  ]);

  const resetForNewSale = useCallback(() => {
    setCurrentStep(2); // Go back to customer data step
    setCart([]);
    setCartGifts([]);
    setOrderDiscounts([]);
    setCouponCode(null);
    setCouponDiscountId(null);
    setCouponError(null);
    setCustomer(DEFAULT_CUSTOMER);
    setShipping(DEFAULT_SHIPPING);
    setPayments([]);
    setChangeEntries([]);
    setClientFound(null);
    setIsAnonymousPurchase(false);
    setCustomerUserId(null);
    setCustomerAccountId(null);
    setSearchQuery("");
    setCreatedOrderId(null);
    setCreatedOrderSaleTypeId(null);
    setCurrentPayment({
      id: crypto.randomUUID(),
      paymentMethodId: "",
      amount: 0,
      confirmationCode: "",
    });
    setCurrentChangeEntry({
      id: crypto.randomUUID(),
      paymentMethodId: "",
      amount: 0,
      confirmationCode: "",
    });

    // Reload products to refresh stock after the sale
    if (configuration?.warehouseId) {
      const stockType = selectedStockTypeId ? parseInt(selectedStockTypeId) : undefined;
      loadProducts(1, "", stockType, configuration.warehouseId);
      setProductPage(1);
    }
  }, [configuration, selectedStockTypeId]);

  const resetAll = useCallback(() => {
    setCurrentStep(1);
    setConfiguration(null);
    setCart([]);
    setCartGifts([]);
    setOrderDiscounts([]);
    setCouponCode(null);
    setCouponDiscountId(null);
    setCouponError(null);
    setCustomer(DEFAULT_CUSTOMER);
    setShipping(DEFAULT_SHIPPING);
    setPayments([]);
    setChangeEntries([]);
    setClientFound(null);
    setIsAnonymousPurchase(false);
    setCustomerUserId(null);
    setCustomerAccountId(null);
    setSearchQuery("");
    setCreatedOrderId(null);
    setCreatedOrderSaleTypeId(null);
    setCurrentPayment({
      id: crypto.randomUUID(),
      paymentMethodId: "",
      amount: 0,
      confirmationCode: "",
    });
    setCurrentChangeEntry({
      id: crypto.randomUUID(),
      paymentMethodId: "",
      amount: 0,
      confirmationCode: "",
    });
  }, []);

  // State for close session modal
  const [showCloseSessionModal, setShowCloseSessionModal] = useState(false);
  const [sessionTotalCashSales, setSessionTotalCashSales] = useState(0);
  const [sessionExpectedAmount, setSessionExpectedAmount] = useState(0);
  const [sessionOtherIngresos, setSessionOtherIngresos] = useState(0);
  const [sessionOtherEgresos, setSessionOtherEgresos] = useState(0);

  // Load session close data:
  // - expectedAmount from business_accounts.total_amount (source of truth)
  // - other_ingresos/other_egresos from get_pos_session_detail SP via RPC,
  //   which uses correct session bounds (opened_at … NOW()+1s for open sessions)
  const loadSessionCloseData = useCallback(async () => {
    if (!POSSessionHook.session?.id) {
      setSessionTotalCashSales(0);
      setSessionExpectedAmount(0);
      setSessionOtherIngresos(0);
      setSessionOtherEgresos(0);
      return;
    }

    try {
      const { data: sessionData, error: sessionError } = await supabase
        .from("pos_sessions")
        .select("total_cash_sales, business_account, opened_at")
        .eq("id", POSSessionHook.session.id)
        .single();

      if (sessionError) throw sessionError;

      setSessionTotalCashSales(Number(sessionData?.total_cash_sales ?? 0) || 0);

      if (sessionData?.business_account) {
        const { data: accountData, error: accountError } = await supabase
          .from("business_accounts")
          .select("total_amount")
          .eq("id", sessionData.business_account)
          .single();

        if (accountError) throw accountError;
        setSessionExpectedAmount(Number(accountData?.total_amount ?? 0) || 0);
      } else {
        setSessionExpectedAmount(0);
      }

      // Ingresos/egresos from get-pos-session-detail edge function (single source of truth).
      // The SP filters movements strictly between opened_at and closed_at/NOW()
      // so only movements made DURING this session appear.
      const detail = await getPOSSessionDetail(POSSessionHook.session.id);
      setSessionOtherIngresos(Number(detail?.session?.other_income ?? 0) || 0);
      setSessionOtherEgresos(Number(detail?.session?.other_expenses ?? 0) || 0);

    } catch (error) {
      console.error("Error loading session close data:", error);
      setSessionTotalCashSales(0);
      setSessionExpectedAmount(0);
      setSessionOtherIngresos(0);
      setSessionOtherEgresos(0);
    }
  }, [POSSessionHook.session?.id]);

  const exitPOS = useCallback(async () => {
    // Load session data and show close modal
    await loadSessionCloseData();
    setShowCloseSessionModal(true);
  }, [loadSessionCloseData]);

  const handleCloseSession = useCallback(async (request: { sessionId: number; closingAmount: number; expectedAmount: number; notes?: string }) => {
    try {
      await POSSessionHook.closeSession(request);
      setShowCloseSessionModal(false);
      navigate("/pos");
    } catch {
      // Error is already handled in hook with toast
    }
  }, [POSSessionHook, navigate]);

  const cancelCloseSession = useCallback(() => {
    setShowCloseSessionModal(false);
  }, []);

  // =============================================
  // RETURN
  // =============================================

  return {
    // Step state
    currentStep,
    nextStep,
    prevStep,
    goToStep,
    canProceedToStep,

    // Cash session (spread all properties)
    session: POSSessionHook.session,
    hasActiveSession: POSSessionHook.hasActiveSession,
    sessionLoading: POSSessionHook.loading,
    openSession: POSSessionHook.openSession,
    closeSession: POSSessionHook.closeSession,
    openingSession: POSSessionHook.opening,
    closingSession: POSSessionHook.closing,

    // Loading states
    loading,
    saving,
    searchingClient,
    productsLoading,

    // Configuration (Step 1)
    configuration,
    priceLists,
    userWarehouseId,
    userWarehouseName,
    confirmConfiguration,

    // Form data
    formData,

    // Products (Step 2)
    cart,
    cartGifts,
    paginatedProducts,
    productPage,
    productPagination,
    searchQuery,
    setSearchQuery,
    selectedStockTypeId,
    setSelectedStockTypeId,
    addToCart,
    handleScan,
    updateCartItem,
    removeFromCart,
    clearCart,
    // Con el monto de los % ya calculado sobre el subtotal actual.
    orderDiscounts: resolvedOrderDiscounts,
    // S-379: con `percent` (con signo) el monto se recalcula al cambiar el subtotal.
    addOrderDiscount: (name: string, amount: number, percent?: number) => {
      setOrderDiscounts((prev) => [
        ...prev,
        { id: crypto.randomUUID(), name, amount, code: "CUSTOM", ...(percent != null ? { percent } : {}) },
      ]);
    },
    removeOrderDiscount: (id: string) => {
      setOrderDiscounts((prev) => prev.filter((d) => d.id !== id));
    },
    appliedRules,
    ruleDiscounts,
    shippingRule,
    ruleApplications,
    variationRuleSavings,
    cartRuleLabels,
    couponCode,
    couponError,
    // Aplicar uno nuevo descarta el motivo del rechazo anterior.
    applyCoupon: (code: string) => {
      setCouponError(null);
      setCouponDiscountId(null);
      setCouponCode(normalizeCouponCode(code));
    },
    removeCoupon: () => {
      setCouponCode(null);
      setCouponDiscountId(null);
      setCouponError(null);
    },
    clearCouponError: () => setCouponError(null),
    productDiscountAmount,
    handleProductPageChange: (page: number) => {
      setProductPage(page);
      if (configuration?.warehouseId) {
        loadProducts(
          page,
          searchQuery,
          selectedStockTypeId ? parseInt(selectedStockTypeId) : undefined,
          configuration.warehouseId
        );
      }
    },

    // Customer (Step 3)
    customer,
    clientFound,
    updateCustomer,
    searchClient,
    isAnonymousPurchase,
    handleAnonymousPurchase,

    // Shipping (Step 4)
    shipping,
    availableShippingCosts,
    allShippingCosts,
    updateShipping,

    // Payments (Step 5)
    payments,
    currentPayment,
    filteredPaymentMethods,
    businessAccounts,
    addPayment,
    removePayment,
    updateCurrentPayment,

    // Change entries (vuelto)
    changeEntries,
    currentChangeEntry,
    addChangeEntry,
    removeChangeEntry,
    updateCurrentChangeEntry,

    // Computed
    subtotal,
    discountAmount,
    shippingCostValue,
    total,
    totalPaid,
    changeAmount,
    canFinalize,

    // Actions
    submitOrder,
    resetForNewSale,
    resetAll,
    exitPOS,

    // Invoicing (Step 6)
    createdOrderId,
    createdOrderSaleTypeId,

    // Close session modal
    showCloseSessionModal,
    sessionTotalCashSales,
    sessionExpectedAmount,
    sessionOtherIngresos,
    sessionOtherEgresos,

    handleCloseSession,
    cancelCloseSession,
  };
};
