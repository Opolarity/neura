// =============================================
// useCreateSale Hook
// Main logic for Create/Edit Sale page
// =============================================

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  applyPriceRules,
  isFranchiseRow,
  ruleItemsForOrder,
  type GiftItem,
  type PriceRuleItem,
  type RuleApplication,
} from "../rules/applyPriceRules";
import { applyShippingRule, sameShippingRule, type ShippingRule } from "../rules/shippingRule";
import { groupRuleApplications, ruleSavingKey, ruleSavingsByVariation, sumApplications } from "../rules/ruleSavings";
import {
  COUPON_NOT_APPLIED_MESSAGE,
  COUPON_PENDING_MESSAGE,
  couponErrorFromSave,
  couponRejectionReason,
  couponRemovedOnSaveMessage,
  normalizeCouponCode,
} from "../rules/coupon";
import { getPriceListIsActiveTrue, getBusinessAccountIsActiveTrue } from "@/shared/services/service";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { measure } from "@/lib/rum";
import { LIMA_TIME_ZONE } from "@/shared/utils/date";
import { useToast } from "@/hooks/use-toast";
import type {
  SaleFormData,
  SaleProduct,
  SalePayment,
  SalesFormDataResponse,
  ShippingCost,
  ProductVariation,
  PriceList,
  LocalNote,
  OrdersSituationsById,
  BusinessAccountOption,
  OrderDiscount,
} from "../types";
import {
  adaptSalesFormData,
  adaptShippingCosts,
  adaptClientSearchResult,
  adaptClientContact,
  mergeClientPrefill,
  adaptPriceLists,
  getIdInventoryTypeAdapter,
  getOrdersSituationsByIdAdapter,
  adaptSaleById,
  adaptSaleByIdProducts,
} from "../adapters";
import {
  fetchSalesFormData,
  fetchShippingCosts,
  searchClientByDocument,
  getClientProfile,
  lookupDocument,
  createOrder,
  updateOrder,
  updateOrderSituation,
  fetchOrderPaidAmount,
  type OrderRefund,
  uploadPaymentVoucher,
  uploadNoteImage,
  updatePaymentVoucherUrl,
  getIdInventoryTypeApi,
  getOrdersSituationsById,
  fetchSaleById,
  fetchSaleByIdProducts,
  changeOrderProducts,
  fetchSaleProducts,
} from "../services";
import { findExactScanMatch } from "../utils/scan";
import { franchiseIntakeErrorToast } from "../utils/franchiseIntakeError";
import { clampPercent, resolveOrderDiscounts, withPercentDiscount } from "../utils/percentDiscount";
import {
  calculateSubtotal,
  calculateDiscountAmount,
  calculateTotal,
  filterShippingCostsByLocation,
  getTodayDate,
} from "../utils";
import { getParameter } from "@/modules/settings/services/Parameters.service";
import { useAuth, useUserProfile } from "@/modules/auth";
import { invokeFunction } from "@/integrations/supabase/invokeFunction";
import { toastError } from "@/shared/utils/toastError";
import { stockShortageFromError, type StockShortage } from "../utils/stockShortage";

// Clave con la que se empareja un descuento devuelto por el motor de reglas contra la fila
// que ya está guardada en order_discounts. Se usa (code, name) porque los codes del motor son
// fallbacks compartidos (SHIPPING_FIXED, FREE_GIFT, …): el code solo no identifica la regla.
const ruleKey = (code?: string | null, name?: string | null) =>
  `${(code ?? "").trim().toLowerCase()}||${(name ?? "").trim().toLowerCase()}`;

const normalizeName = (name?: string | null) => (name ?? "").trim().toLowerCase();

const INITIAL_FORM_DATA: SaleFormData = {
  documentType: "",
  documentNumber: "",
  customerName: "",
  customerLastname: "",
  customerLastname2: "",
  email: "",
  phone: "",
  phoneWhatsapp: "",
  saleType: "",
  priceListId: "",
  saleDate: getTodayDate(),
  vendorName: "",
  shippingMethod: "",
  shippingMethodId: "",
  shippingCost: "",
  countryId: "",
  stateId: "",
  cityId: "",
  neighborhoodId: "",
  address: "",
  addressReference: "",
  receptionPerson: "",
  receptionPhone: "",
  withShipping: false,
  employeeSale: false,
  notes: "",
};

const CLIENT_PREFILL_FIELDS = [
  "email",
  "phone",
  "phoneWhatsapp",
  "countryId",
  "stateId",
  "cityId",
  "neighborhoodId",
  "address",
  "addressReference",
] as const;

type ClientPrefill = Partial<
  Pick<SaleFormData, (typeof CLIENT_PREFILL_FIELDS)[number]>
>;

const createEmptyPayment = (): SalePayment => ({
  id: crypto.randomUUID(),
  paymentMethodId: "",
  amount: "",
  confirmationCode: "",
  voucherUrls: [],
  voucherFiles: [],
  voucherPreviews: [],
  businessAccountId: "",
  completed: false,
});

// Máximo de comprobantes por pago/vuelto (T-116)
export const MAX_VOUCHERS = 3;

// Cantidad total de comprobantes (existentes en servidor + archivos nuevos)
const voucherCount = (p: SalePayment): number =>
  (p.voucherUrls?.length ?? 0) + (p.voucherFiles?.length ?? 0);

interface SaleSnapshot {
  formData: SaleFormData;
  products: SaleProduct[];
  payments: SalePayment[];
  changeEntries: SalePayment[];
  orderSituation: string;
  orderDiscounts: OrderDiscount[];
}

// Copia comparable de la venta, para saber si tiene cambios sin guardar. Las filas de
// pago vacías no cuentan: no se guardan, y una venta sin pagos se abre con una.
const serializeSale = (sale: SaleSnapshot): string => {
  const comparable = (entries: SalePayment[]) =>
    entries
      .filter((p) => p.paymentMethodId && p.amount)
      .map((p) => ({ ...p, voucherFiles: [] }));
  return JSON.stringify({
    ...sale,
    payments: comparable(sale.payments),
    changeEntries: comparable(sale.changeEntries),
  });
};

export const useCreateSale = () => {
  const {user, appUser} = useAuth();
  const { ensureProfile } = useUserProfile();
  const navigate = useNavigate();
  const { id: orderId } = useParams();
  const { toast } = useToast();

  // Loading states
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchingClient, setSearchingClient] = useState(false);
  const [priceListsLoading, setPriceListsLoading] = useState(true);
  const [loadingWarehouse, setLoadingWarehouse] = useState(true);

  // Price list modal state
  const [showPriceListModal, setShowPriceListModal] = useState(true);
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);

  // User warehouse / branch state
  const [userWarehouseId, setUserWarehouseId] = useState<number | null>(null);
  const [userWarehouseName, setUserWarehouseName] = useState<string>("");
  const [userWarehouseCode, setUserWarehouseCode] = useState<string>("");
  const [userBranchAddress, setUserBranchAddress] = useState<string>("");

  // Form data
  const [formData, setFormData] = useState<SaleFormData>(INITIAL_FORM_DATA);
  const [products, setProducts] = useState<SaleProduct[]>([]);
  const [payments, setPayments] = useState<SalePayment[]>([
    createEmptyPayment(),
  ]);
  const [currentPayment, setCurrentPayment] =
    useState<SalePayment>(createEmptyPayment());
  // Change entries state (for returning change to customer)
  const [changeEntries, setChangeEntries] = useState<SalePayment[]>([]);
  const [currentChangeEntry, setCurrentChangeEntry] =
    useState<SalePayment>(createEmptyPayment());
  const [orderSituation, setOrderSituation] = useState<string>("");
  const [savedOrderSituation, setSavedOrderSituation] = useState<string>("");
  const [currentStatusCode, setCurrentStatusCode] = useState<string>("");
  const [currentSituationCode, setCurrentSituationCode] = useState<string>("");

  // Cancelación de pedido (flujo propio, fuera del combo de situaciones)
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelPaidAmount, setCancelPaidAmount] = useState(0);
  const [cancelling, setCancelling] = useState(false);

  // Prendas sin stock que no dejaron pasar la venta a una entrega física
  const [stockShortage, setStockShortage] = useState<StockShortage | null>(null);

  const [orderSaleType, setOrderSaleType] = useState<{ id: number; name: string } | null>(null);

  // Dropdown data
  const [salesData, setSalesData] = useState<SalesFormDataResponse | null>(
    null,
  );
  const [allShippingCosts, setAllShippingCosts] = useState<ShippingCost[]>([]);
  const [businessAccounts, setBusinessAccounts] = useState<BusinessAccountOption[]>([]);

  // UI state
  const [clientFound, setClientFound] = useState<boolean | null>(null);
  const [isExistingClient, setIsExistingClient] = useState<boolean>(false); // true only if found in accounts table
  const [isAnonymousPurchase, setIsAnonymousPurchase] = useState(false);
  const [isConsignment, setIsConsignment] = useState(false);
  const [sendingToFranchisee, setSendingToFranchisee] = useState(false);
  const [sendedToFranchiseAt, setSendedToFranchiseAt] = useState<string | null>(null);
  const [sendedToFranchiseBy, setSendedToFranchiseBy] = useState<string | null>(null);
  const [clientHasTenantReference, setClientHasTenantReference] = useState(false);
  const [clientTenantReference, setClientTenantReference] = useState<string | null>(null);
  // Franquiciado sin Neura: no hay sistema al que enviarle la consignación.
  const [clientWithoutNeura, setClientWithoutNeura] = useState(false);
  const [customerUserId, setCustomerUserId] = useState<string | null>(null);
  const [customerAccountId, setCustomerAccountId] = useState<number | null>(null);
  const clientPrefillRef = useRef<ClientPrefill>({});
  const [cartGifts, setCartGifts] = useState<GiftItem[]>([]);
  const [appliedRules, setAppliedRules] = useState<{ message: string; rule_name: string }[]>([]);
  // T-360: regla de envío del motor (envío gratis, descuento o precio fijo de envío).
  const [shippingRule, setShippingRule] = useState<ShippingRule | null>(null);
  // T-1158: unidades y descuento de cada regla para los productos que pasaron por
  // el motor en esta sesión (en una venta creada, solo los agregados al editarla).
  const [sessionRuleItems, setSessionRuleItems] = useState<PriceRuleItem[]>([]);
  // ...y cada vez que se aplicó cada regla, solo para listarlas en el resumen.
  const [sessionRuleApplications, setSessionRuleApplications] = useState<RuleApplication[]>([]);
  // T-340: cupón aplicado (solo en ventas nuevas, decisión de Diego), id que el
  // motor devolvió para registrar el uso y motivo del último rechazo. Un cupón
  // rechazado no queda aplicado: se suelta el código y el motivo se muestra hasta
  // aplicar otro o editar el campo.
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [couponDiscountId, setCouponDiscountId] = useState<number | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  // Corrida vigente del motor: una respuesta vieja no pisa a la última.
  const rulesRunRef = useRef(0);
  const [selectedVariation, setSelectedVariation] =
    useState<ProductVariation | null>(null);
  const [selectedStockTypeId, setSelectedStockTypeId] = useState<string>("");

  // Notes state (chat-style)
  const [notes, setNotes] = useState<LocalNote[]>([]);
  const [newNoteText, setNewNoteText] = useState("");
  const [noteImageFile, setNoteImageFile] = useState<File | null>(null);
  const [noteImagePreview, setNoteImagePreview] = useState<string | null>(null);

  // Order discounts state
  const [orderDiscounts, setOrderDiscounts] = useState<OrderDiscount[]>([]);
  const [orderReturns, setOrderReturns] = useState<import("../types/Sales.types").SaleReturn[]>([]);
  // Se devolvió dinero con un pago de retorno: el pago sale "Reembolsado".
  const [orderRefunded, setOrderRefunded] = useState(false);
  const [customerPoints, setCustomerPoints] = useState<{ lvl: string; points: number } | null>(null);
  // id null = regla que el motor aplicó en esta sesión y todavía no está en order_discounts.
  const [savedPriceRules, setSavedPriceRules] = useState<Array<{ id: number | null; code: string; name: string; discount_amount: number }>>([]);

  // History modal state
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<number>(null);
  const [orderSituationTable, setOrderSituationTable] = useState<
    OrdersSituationsById[]
  >([]);
  const [originalState, setOriginalState] = useState<string | null>(null);
  const [originalProducts, setOriginalProducts] = useState<SaleProduct[]>([]);
  const [lastSavedAt, setLastSavedAt] = useState<number>(0);
  const [productsUnlocked, setProductsUnlocked] = useState(false);

  // Products table pagination (client-side)
  const [productsTablePage, setProductsTablePage] = useState(1);
  const [productsTableSize, setProductsTableSize] = useState(20);
  const [productsTableSearchQuery, setProductsTableSearchQuery] = useState("");

  useEffect(() => {
    if (lastSavedAt > 0) setProductsUnlocked(false);
  }, [lastSavedAt]);

  // Load initial form data, user warehouse, and business accounts
  useEffect(() => {
    loadFormData();
    loadUserWarehouse();
    loadBusinessAccounts();
  }, []);

  // Load price lists on mount
  useEffect(() => {
    loadPriceLists();
  }, []);

  // Load order data when editing (skip modal if editing)
  useEffect(() => {
    if (orderId && salesData) {
      loadOrderData(parseInt(orderId));
      setShowPriceListModal(false); // Don't show modal when editing
    }
  }, [orderId, salesData]);

  // Autofill vendor name with the logged-in user's account name when creating a new sale
  // (when editing, vendorName comes from the order's seller via loadOrderData)
  useEffect(() => {
    if (!orderId && appUser?.accountName) {
      setFormData((prev) => ({ ...prev, vendorName: appUser.accountName }));
    }
  }, [orderId, appUser]);

  // Load shipping costs when location changes
  useEffect(() => {
    if (formData.withShipping) {
      loadShippingCosts();
    }
  }, [formData.withShipping]);

  useEffect(() => {
    const load = async () => {
      if (createdOrderId) {
        const data = await getOrdersSituationsById(createdOrderId);
        const history = getOrdersSituationsByIdAdapter(data);
        setOrderSituationTable(history);
      }
    };
    load();
  }, [createdOrderId]);



  // Computed: Available shipping costs based on selected location
  const availableShippingCosts = useMemo(() => {
    if (
      !formData.countryId ||
      !formData.stateId ||
      !formData.cityId ||
      !formData.neighborhoodId
    ) {
      return [];
    }
    return filterShippingCostsByLocation(
      allShippingCosts,
      Number(formData.countryId),
      Number(formData.stateId),
      Number(formData.cityId),
      Number(formData.neighborhoodId),
    );
  }, [
    allShippingCosts,
    formData.countryId,
    formData.stateId,
    formData.cityId,
    formData.neighborhoodId,
  ]);

  // Computed: Filtered states by country
  const filteredStates = useMemo(() => {
    if (!salesData?.states || !formData.countryId) return [];
    return salesData.states.filter(
      (s) => s.countryId === Number(formData.countryId),
    );
  }, [salesData?.states, formData.countryId]);

  // Computed: Filtered cities by state
  const filteredCities = useMemo(() => {
    if (!salesData?.cities || !formData.stateId) return [];
    return salesData.cities.filter(
      (c) => c.stateId === Number(formData.stateId),
    );
  }, [salesData?.cities, formData.stateId]);

  // Computed: Filtered neighborhoods by city
  const filteredNeighborhoods = useMemo(() => {
    if (!salesData?.neighborhoods || !formData.cityId) return [];
    return salesData.neighborhoods.filter(
      (n) => n.cityId === Number(formData.cityId),
    );
  }, [salesData?.neighborhoods, formData.cityId]);

  // Computed: Totals
  const subtotal = useMemo(() => calculateSubtotal(products), [products]);
  const productDiscountAmount = useMemo(
    () => calculateDiscountAmount(products),
    [products],
  );
  // Las dos listas son disjuntas por construcción: sp_get_sale_by_id devuelve en `discounts`
  // solo las filas CUSTOM (manuales) y en `pricerules` todo lo que escribió el motor de reglas,
  // y el motor mergea en savedPriceRules, nunca en orderDiscounts. Por eso se suman directo.
  // Los descuentos de regla a nivel de subtotal (percent/fixed_discount_subtotal) y el recargo
  // por método de pago traen monto real y deben afectar el total. Los que descuentan sobre el
  // precio de línea guardan 0, así que sumarlos no altera nada.
  // S-379: los ajustes manuales en % se convierten a S/ sobre el subtotal neto.
  const resolvedOrderDiscounts = useMemo(
    () => resolveOrderDiscounts(orderDiscounts, subtotal),
    [orderDiscounts, subtotal],
  );
  const extraDiscountsAmount = useMemo(
    () =>
      resolvedOrderDiscounts.reduce((sum, d) => sum + d.amount, 0) +
      savedPriceRules.reduce((sum, r) => sum + r.discount_amount, 0),
    [resolvedOrderDiscounts, savedPriceRules],
  );
  const discountAmount = extraDiscountsAmount;
  const shippingCostValue = formData.shippingCost
    ? parseFloat(formData.shippingCost)
    : 0;
  const total = useMemo(
    () => subtotal + extraDiscountsAmount + shippingCostValue,
    [subtotal, extraDiscountsAmount, shippingCostValue],
  );

  // T-1158: filas del motor tal como se guardan con la venta. El ahorro del envío es el
  // costo del método menos lo cobrado; al editar una venta el envío no pasa por la regla,
  // así que no se registra.
  const priceRuleItems = useMemo(
    () =>
      ruleItemsForOrder(
        sessionRuleItems,
        !orderId && formData.withShipping
          ? Number(allShippingCosts.find((sc) => sc.id.toString() === formData.shippingMethod)?.cost ?? NaN)
          : null,
        formData.withShipping ? parseFloat(formData.shippingCost) || 0 : null,
      ),
    [sessionRuleItems, orderId, formData.withShipping, formData.shippingMethod, formData.shippingCost, allShippingCosts],
  );
  // Cada vez que se aplicó cada regla, para listarlas en el resumen (ya están en los precios).
  const ruleApplications = useMemo(
    () => groupRuleApplications(sessionRuleApplications, priceRuleItems),
    [sessionRuleApplications, priceRuleItems],
  );
  // Ahorro de las reglas cuya fila guarda 0 porque descuentan dentro del precio de los
  // productos o del envío. Solo las de esta sesión: las ya guardadas no traen el detalle.
  const includedRuleSavings = useMemo(() => {
    const keys = new Set(
      savedPriceRules.filter((r) => r.id == null && r.discount_amount === 0).map((r) => ruleSavingKey(r.name)),
    );
    return [...keys].reduce((sum, key) => sum + sumApplications(ruleApplications.get(key)), 0);
  }, [savedPriceRules, ruleApplications]);
  const variationRuleSavings = useMemo(
    () => ruleSavingsByVariation(sessionRuleItems, products),
    [sessionRuleItems, products],
  );
  // Costo del método antes de la regla de envío, para mostrarlo tachado. Solo en ventas
  // nuevas (al editar, el envío no pasa por la regla) y solo si la regla lo bajó.
  const shippingCostBeforeRule = useMemo(() => {
    if (orderId || !formData.withShipping || !shippingRule) return null;
    const method = allShippingCosts.find((sc) => sc.id.toString() === formData.shippingMethod);
    const base = Number(method?.cost);
    return Number.isFinite(base) && base > shippingCostValue ? base : null;
  }, [orderId, formData.withShipping, formData.shippingMethod, shippingRule, allShippingCosts, shippingCostValue]);

  // Computed: Check if selected document type is persona jurídica (company)
  const isPersonaJuridica = useMemo(() => {
    if (!formData.documentType || !salesData?.documentTypes) return false;
    const selectedDocType = salesData.documentTypes.find(
      (dt) => dt.id.toString() === formData.documentType,
    );
    return selectedDocType?.personType === 2;
  }, [formData.documentType, salesData?.documentTypes]);

  // Computed: Check if current situation code contains "VIR" (virtual - products locked by default)
  const isVirSituation = useMemo(() => {
    if (!orderId) return false;
    return currentSituationCode.includes("VIR");
  }, [currentSituationCode, orderId]);

  // Computed: Check if current situation has PHY code (physical - no edits allowed)
  const isPhySituation = useMemo(() => {
    if (!orderId) return false;
    if (!orderSituation || !salesData?.situations) return false;
    const currentSituation = salesData.situations.find(
      (s) => s.id.toString() === orderSituation,
    );
    return currentSituation?.code?.endsWith("-PHY") ?? false;
  }, [orderSituation, salesData?.situations, orderId]);

  // Apply price rules whenever products changes
  useEffect(() => {
    const runId = ++rulesRunRef.current;
    const regularItems = products.filter(item => !item.isGift);

    if (regularItems.length === 0 || !formData.priceListId) {
      if (products.some(i => i.isGift)) setProducts(regularItems);
      setCartGifts([]);
      setShippingRule(null);
      setSessionRuleItems([]);
      setSessionRuleApplications([]);
      // Sin carrito no hay nada que validar: el código se conserva y se vuelve a
      // validar al agregar productos.
      setCouponDiscountId(null);
      // Sin carrito no hay regla que aplicar: se sueltan las que el motor había devuelto en
      // esta sesión (id null). Las ya persistidas son historial de la venta y se conservan.
      setSavedPriceRules((prev) => (prev.some((r) => r.id == null) ? prev.filter((r) => r.id != null) : prev));
      return;
    }

    const run = async () => {
      // Products loaded from order_products keep their exact prices — skip rules engine.
      // Lo mismo una línea con el precio escrito a mano: el motor parte del precio de
      // catálogo y lo pisaba al salir del campo.
      const keepsPrice = (item: SaleProduct) => !!item.fromOrder || !!item.manualPrice;
      const newItems = regularItems.filter(item => !keepsPrice(item));

      let updatedNewItems = newItems;
      let gifts: any[] = [];
      // El cupón solo se ofrece en ventas nuevas: en una venta creada no viaja.
      const activeCoupon = orderId ? null : couponCode;

      if (newItems.length > 0) {
        console.log('[useCreateSale] Calling applyPriceRules with:', {
          itemCount: newItems.length,
          priceListId: formData.priceListId,
          customerUserId,
          customerAccountId,
        });
        const result = await applyPriceRules(
          newItems,
          formData.priceListId,
          customerUserId,
          customerAccountId,
          null,
          activeCoupon
        );
        // El carrito o el cupón cambiaron mientras tanto: manda la corrida nueva.
        if (runId !== rulesRunRef.current) return;

        if (activeCoupon) {
          const rejection = couponRejectionReason(result);
          if (rejection) {
            // Rechazado (expirado, inexistente, sin cumplir condiciones, ya no aplica
            // tras cambiar el carrito o el motor no respondió): se suelta el código,
            // con lo que el motor vuelve a correr sin él y recalcula precios, reglas
            // y total. El motivo queda visible; esa corrida sin cupón no lo borra.
            setCouponCode(null);
            setCouponDiscountId(null);
            setCouponError(rejection);
          } else {
            setCouponDiscountId(result.couponDiscountId);
          }
        } else {
          setCouponDiscountId(null);
        }
        console.log('[useCreateSale] applyPriceRules result:', {
          appliedRules: result.appliedRules,
          discounts: result.discounts,
          firstItemPrice: result.items[0]?.price,
          firstItemOriginalPrice: result.items[0]?.originalPrice,
        });
        updatedNewItems = result.items;
        gifts = result.gifts;
        // Solo los mensajes de las reglas que de verdad aplicaron: el motor devuelve en
        // `discounts` únicamente esas (T-1158).
        const effectiveRules = new Set(result.discounts.map((d) => ruleSavingKey(d.name)));
        setAppliedRules(
          result.appliedRules
            .filter((r) => effectiveRules.has(ruleSavingKey(r.rule_name)))
            .map((r) => ({ message: r.message, rule_name: r.rule_name })),
        );
        setShippingRule((prev) => (sameShippingRule(prev, result.shippingRule) ? prev : result.shippingRule));
        setSessionRuleItems(result.ruleItems);
        setSessionRuleApplications(result.ruleApplications);

        // Los descuentos del motor se mergean contra savedPriceRules, NUNCA contra
        // orderDiscounts: esa lista es solo de descuentos manuales (CUSTOM) y las filas del
        // motor viven en pricerules. Mezclarlas hacía que el merge nunca encontrara la fila ya
        // guardada, la reenviara sin id y update-order insertara una fila nueva en cada
        // guardado (venta 177544: 105 filas de "DELIVERY + S/.2").
        setSavedPriceRules((prev) => {
          const merged = [...prev];
          const used = new Set<number>();

          for (const disc of result.discounts) {
            if (isFranchiseRow(disc.code)) continue;

            const matchable = (r: typeof merged[number], i: number) => !used.has(i) && !isFranchiseRow(r.code);
            let idx = merged.findIndex((r, i) => matchable(r, i) && ruleKey(r.code, r.name) === ruleKey(disc.code, disc.name));
            // Segundo pase por nombre: cubre la regla que se guardó con un code fallback y
            // después recibió el suyo propio (o al revés).
            if (idx < 0) idx = merged.findIndex((r, i) => matchable(r, i) && normalizeName(r.name) === normalizeName(disc.name));

            if (idx >= 0) {
              used.add(idx);
              // A las filas ya persistidas no se les toca el monto: el motor corrió solo sobre
              // newItems, así que su monto es el del delta y no el de la venta completa, y
              // update-order tampoco lo actualizaría. Limitación conocida y preexistente: un
              // descuento de subtotal no se re-escala al agregar productos a una venta ya creada.
              if (merged[idx].id == null) {
                merged[idx] = { ...merged[idx], discount_amount: disc.amount, code: disc.code || merged[idx].code };
              }
            } else {
              merged.push({ id: null, name: disc.name, discount_amount: disc.amount, code: disc.code });
            }
          }

          // Las reglas de esta sesión que el motor dejó de devolver (se quitó el producto que
          // las disparaba) se caen; las persistidas se quedan.
          const stillReturned = new Set(result.discounts.map((d) => ruleKey(d.code, d.name)));
          return merged.filter((r) => r.id != null || stillReturned.has(ruleKey(r.code, r.name)));
        });
      } else {
        setShippingRule(null);
        setSessionRuleItems([]);
        setSessionRuleApplications([]);
        setAppliedRules([]);
        // Sin prendas que evaluar el cupón no aplica a nada: se suelta con su motivo.
        if (activeCoupon) {
          setCouponCode(null);
          setCouponError(COUPON_NOT_APPLIED_MESSAGE);
        }
        setCouponDiscountId(null);
        // Ningún producto nuevo que evaluar: se sueltan las reglas no persistidas de la sesión.
        setSavedPriceRules((prev) => (prev.some((r) => r.id == null) ? prev.filter((r) => r.id != null) : prev));
      }

      const defaultStockTypeId = regularItems[0]?.stockTypeId ?? 1;
      const defaultStockTypeName = regularItems[0]?.stockTypeName ?? "";

      const giftItems: typeof products = gifts.map(gift => ({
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
        isGift: true,
      }));

      setCartGifts(gifts);

      // Rebuild in original order: fromOrder and manual items keep their price, the rest get ruled prices.
      // Del motor solo se toma el precio: cantidad, descuento unitario y tipo de inventario son
      // de cada línea. Se empareja por posición (el motor devuelve los ítems en el mismo orden):
      // buscar por variación hacía que una segunda línea de la misma variación (otro tipo de
      // inventario) se volviera copia de la primera.
      let ruledIndex = 0;
      const updatedRegular = regularItems.map(item => {
        if (keepsPrice(item)) return item;
        const ruled = updatedNewItems[ruledIndex++];
        // S-379: un descuento en % se recalcula con el precio nuevo de la línea.
        return ruled ? withPercentDiscount({ ...item, price: ruled.price }) : item;
      });

      const pricesChanged = updatedRegular.some((u, i) => u.price !== regularItems[i].price);
      const currentGiftIds = products.filter(i => i.isGift).map(i => i.variationId).join(",");
      const newGiftIds = giftItems.map(i => i.variationId).join(",");
      const giftsChanged = currentGiftIds !== newGiftIds;

      if (pricesChanged || giftsChanged) {
        setProducts([...updatedRegular, ...giftItems]);
      }
    };

    run();
  }, [products, formData.priceListId, customerUserId, customerAccountId, couponCode, orderId]);

  // T-360: el costo de envío de una venta nueva pasa por la regla de envío del motor,
  // con la misma aritmética que el chatbot. Se re-aplica solo cuando cambia el método o
  // la regla: si el usuario edita el costo a mano, su valor manda hasta el próximo
  // cambio. Una venta ya creada conserva el envío guardado (el motor solo corre sobre
  // productos nuevos).
  const appliedShippingKey = useRef<string | null>(null);
  useEffect(() => {
    if (orderId || !formData.shippingMethod) {
      appliedShippingKey.current = null;
      return;
    }
    const method = allShippingCosts.find((sc) => sc.id.toString() === formData.shippingMethod);
    if (!method) return;

    const key = `${formData.shippingMethod}|${shippingRule?.operator ?? ""}|${shippingRule?.value ?? ""}`;
    if (appliedShippingKey.current === key) return;
    appliedShippingKey.current = key;

    const cost = applyShippingRule(Number(method.cost) || 0, shippingRule).toString();
    setFormData((prev) => (prev.shippingCost === cost ? prev : { ...prev, shippingCost: cost }));
  }, [orderId, formData.shippingMethod, shippingRule, allShippingCosts]);

  // Computed: Check if current status has COM code (completed - no payment edits allowed)
  const isComSituation = useMemo(() => {
    if (!orderId) return false;
    return currentStatusCode === "COM";
  }, [currentStatusCode, orderId]);

  // Computed: con la entrega ya hecha, la venta se cancela, devuelve o cambia
  // desde «Cambios y devoluciones».
  // Las de consignación las registra el franquiciado desde su sistema.
  const canReturnOrder = useMemo(
    () => !!orderId && currentSituationCode.endsWith("-PHY") && !isConsignment,
    [orderId, currentSituationCode, isConsignment],
  );

  const reloadSale = () => {
    if (orderId) loadOrderData(parseInt(orderId), { silent: true });
  };

  // Computed: Filter situations to only show those with order >= saved (DB) situation's order
  // Computed: una orden con entrega física ya no se cancela — su stock fue
  // descontado y liberarlo devolvería mercadería que salió (o que un retorno
  // ya reingresó). El backend valida sobre el historial completo; aquí basta
  // con la situación vigente para decidir si mostrar el botón.
  const canCancelOrder = useMemo(() => {
    if (!orderId || !currentSituationCode) return false;
    return (
      !currentSituationCode.includes("PHY") &&
      currentSituationCode !== "CAN-HDN"
    );
  }, [orderId, currentSituationCode]);

  const filteredSituations = useMemo(() => {
    if (!salesData?.situations) return [];
    // Reembolsado lo pone el sistema al registrar una devolución: no se ofrece
    // en una venta nueva.
    if (!orderId) return salesData.situations.filter((s) => s.code !== "REB-HDN");

    const baseId = savedOrderSituation || orderSituation;
    if (!baseId) return salesData.situations;

    const baseSituation = salesData.situations.find(
      (s) => s.id.toString() === baseId,
    );
    if (!baseSituation || baseSituation.order == null) return salesData.situations;

    return salesData.situations.filter((s) => {
      // La situación vigente siempre está en la lista: es el value del Select y
      // sin su item el combo se ve vacío. Pasa con una orden ya cancelada
      // (CAN-HDN deja de ser cancelable) o reembolsada (REB-HDN nunca es
      // seleccionable).
      if (s.id.toString() === baseId) return true;

      return (
        s.order != null &&
        s.order >= baseSituation.order &&
        // Reembolsado lo pone el sistema al registrar un retorno, nunca el
        // usuario. Cancelado sí sigue en el combo (es donde se manejaba
        // siempre), pero solo mientras la orden pueda cancelarse.
        s.code !== "REB-HDN" &&
        (s.code !== "CAN-HDN" || canCancelOrder)
      );
    });
  }, [
    savedOrderSituation,
    orderSituation,
    salesData?.situations,
    orderId,
    canCancelOrder,
  ]);

  // Computed: Available sale types — always includes the order's current sale type (e.g. POS)
  const availableSaleTypes = useMemo(() => {
    const base = salesData?.saleTypes || [];
    if (!orderSaleType) return base;
    const alreadyIncluded = base.some((st) => st.id === orderSaleType.id);
    if (alreadyIncluded) return base;
    return [orderSaleType, ...base];
  }, [salesData?.saleTypes, orderSaleType]);

  // Computed: Filter payment methods based on selected sale type
  const filteredPaymentMethods = useMemo(() => {
    if (!salesData?.paymentMethods) return [];
    if (!formData.saleType) return salesData.paymentMethods;

    const linkedPmIds = salesData.paymentMethodSaleTypes
      .filter((pmst) => pmst.saleTypeId.toString() === formData.saleType)
      .map((pmst) => pmst.paymentMethodId);

    if (linkedPmIds.length === 0) return [];

    return salesData.paymentMethods.filter((pm) => linkedPmIds.includes(pm.id));
  }, [formData.saleType, salesData?.paymentMethods, salesData?.paymentMethodSaleTypes]);

  // Load form data from API
  const loadFormData = async () => {
    try {
      const data = await fetchSalesFormData();
      setSalesData(adaptSalesFormData(data));
      const dataTypeId = await getIdInventoryTypeApi();
      const tId = getIdInventoryTypeAdapter(dataTypeId);
      setSelectedStockTypeId(tId.toString());
    } catch (error) {
      console.error("Error loading form data:", error);
      toastError(error, "No se pudieron cargar los datos del formulario");
    } finally {
      // Only set loading to false if NOT editing (orderId will trigger loadOrderData)
      if (!orderId) {
        setLoading(false);
      }
    }
  };

  // Load shipping costs
  const loadShippingCosts = async () => {
    try {
      const data = await fetchShippingCosts();

      setAllShippingCosts(adaptShippingCosts(data || []));
    } catch (error) {
      console.error("Error loading shipping costs:", error);
    }
  };

  // Load price lists
  const loadPriceLists = async () => {
    try {
      setPriceListsLoading(true);
      const data = await getPriceListIsActiveTrue();
      setPriceLists(adaptPriceLists(data || []));
    } catch (error) {
      console.error("Error loading price lists:", error);
      toastError(error, "No se pudieron cargar las listas de precios");
    } finally {
      setPriceListsLoading(false);
    }
  };

  // Load business accounts from shared service
  const loadBusinessAccounts = async () => {
    try {
      const data = await getBusinessAccountIsActiveTrue();
      setBusinessAccounts(
        (data || []).map((item: any) => ({
          id: item.id,
          name: item.name,
          bank: item.bank,
        }))
      );
    } catch (error) {
      console.error("Error loading business accounts:", error);
    }
  };

  // Load user's assigned warehouse from profile
  const loadUserWarehouse = async () => {
    try {
      setLoadingWarehouse(true);
      const profile = await ensureProfile();
      if (!profile) return;

      if (profile.warehouse_id) {
        setUserWarehouseId(profile.warehouse_id);
        setUserWarehouseName(profile.warehouses?.name ?? "");
        setUserWarehouseCode(profile.warehouses?.code ?? "");
      }

      if (profile.branch_id) {
        setUserBranchAddress(
          (profile.branches as { address?: string } | null)?.address ?? ""
        );
      }
    } catch (error) {
      console.error("Error loading user warehouse:", error);
    } finally {
      setLoadingWarehouse(false);
    }
  };

  // Handle price list and sale type selection from modal
  const handleSelectPriceList = useCallback((id: string, saleTypeId?: string) => {
    setFormData((prev) => ({ ...prev, priceListId: id, ...(saleTypeId ? { saleType: saleTypeId } : {}) }));
    setShowPriceListModal(false);
  }, []);

  // Load order data for editing (using consolidated Edge Function)
  // silent: recarga la venta sin el loader de pantalla completa (guardado desde
  // el courier, que no debe desmontar la sección mientras genera la guía).
  const loadOrderData = async (id: number, opts: { silent?: boolean } = {}) => {
    try {
      if (!opts.silent) setLoading(true);

      // Parallel calls: order data + products
      const [data, productsData] = await Promise.all([
        fetchSaleById(id),
        fetchSaleByIdProducts(id),
      ]);
      const adapted = adaptSaleById(data);
      const adaptedProducts = adaptSaleByIdProducts(productsData);

      // Set all state at once
      setFormData(adapted.formData);
      setProducts(adaptedProducts);
      setOriginalProducts(adaptedProducts);
      setPayments(
        adapted.payments.length > 0
          ? adapted.payments
          : [createEmptyPayment()]
      );
      setChangeEntries(adapted.changeEntries || []);
      setOrderSituation(adapted.currentSituation);
      setSavedOrderSituation(adapted.currentSituation);
      setCurrentSituationCode(adapted.currentSituationCode || "");
      setCurrentStatusCode(adapted.currentStatusCode || "");
      setOrderSaleType(adapted.orderSaleType || null);
      setClientFound(true);
      setCreatedOrderId(id);
      setOrderDiscounts(adapted.orderDiscounts || []);
      setOrderReturns(adapted.returns || []);
      setOrderRefunded(adapted.refunded);
      setCustomerPoints(adapted.customerPoints ?? null);
      setSavedPriceRules(adapted.pricerules || []);
      setIsConsignment(adapted.isConsignment);
      setSendedToFranchiseAt(adapted.sendedToFranchiseAt);
      setSendedToFranchiseBy(adapted.sendedToFranchiseBy);

      // Load notes from DB
      await loadNotesFromDB(id);
      // Override warehouse with order's warehouse when editing
      if (adapted.orderWarehouseId) {
        setUserWarehouseId(adapted.orderWarehouseId);
        // Fetch warehouse code for the consignment API
        const { data: warehouseData } = await supabase
          .from("warehouses")
          .select("code")
          .eq("id", adapted.orderWarehouseId)
          .maybeSingle();
        if (warehouseData) {
          setUserWarehouseCode((warehouseData as any).code || "");
        }
      }

      // Detect anonymous purchase: document_type = "0" and document_number = " "
      const isAnonymous =
        adapted.formData.documentType === "0" &&
        adapted.formData.documentNumber === " ";
      if (isAnonymous) {
        setIsAnonymousPurchase(true);
      }

      // Fetch tenant_reference from accounts for consignment feature (non-anonymous orders only)
      if (!isAnonymous && adapted.formData.documentNumber) {
        const docNumber = String(adapted.formData.documentNumber).trim();
        const docTypeId = parseInt(adapted.formData.documentType || "");

        let accountData: {
          id: number;
          tenant_reference: string | null;
          franchise_without_neura: boolean;
        } | null = null;

        // Try with both document_type_id + document_number (more precise)
        if (!isNaN(docTypeId)) {
          const { data } = await supabase
            .from("accounts")
            .select("id, tenant_reference, franchise_without_neura")
            .eq("document_type_id", docTypeId)
            .eq("document_number", docNumber)
            .maybeSingle();
          accountData = data;
        }

        // Fallback: query only by document_number (handles type mismatch or missing doc type)
        if (!accountData) {
          const { data } = await supabase
            .from("accounts")
            .select("id, tenant_reference, franchise_without_neura")
            .eq("document_number", docNumber)
            .maybeSingle();
          accountData = data;
        }

        if (accountData) {
          setCustomerAccountId(accountData.id);
          setIsExistingClient(true);
          setClientHasTenantReference(accountData.tenant_reference != null);
          setClientTenantReference(accountData.tenant_reference ?? null);
          setClientWithoutNeura(accountData.franchise_without_neura);
        }
      }

      // Snapshot for dirty checking
      setOriginalState(serializeSale({
        formData: adapted.formData,
        products: adaptedProducts,
        payments: adapted.payments,
        changeEntries: adapted.changeEntries || [],
        orderSituation: adapted.currentSituation,
        orderDiscounts: adapted.orderDiscounts || [],
      }));

    } catch (error) {
      console.error("Error loading order:", error);
      toastError(error, "No se pudo cargar la venta");
    } finally {
      if (!opts.silent) setLoading(false);
    }
  };

  // Handle form input changes
  const handleInputChange = useCallback(
    (field: keyof SaleFormData, value: string | boolean) => {
      // When saleType changes, reset current payment method selection
      if (field === "saleType") {
        setCurrentPayment(createEmptyPayment());
      }

      // When document type changes to persona jurídica, clear lastname fields
      if (field === "documentType" && typeof value === "string") {
        const selectedDocType = salesData?.documentTypes.find(
          (dt) => dt.id.toString() === value,
        );
        if (selectedDocType?.personType === 2) {
          // Persona jurídica: clear lastnames
          setFormData((prev) => ({
            ...prev,
            [field]: value,
            customerLastname: "",
            customerLastname2: "",
          }));
          return;
        }
      }

      setFormData((prev) => ({ ...prev, [field]: value }));

      // When document type or number changes, reset customer context
      // so stale level discounts don't persist from a previous client
      if (field === "documentType" || field === "documentNumber") {
        setCustomerUserId(null);
        setCustomerAccountId(null);
        setAppliedRules([]);
      }

      // Sin envío no hay costo: si quedara, seguiría sumando al total
      if (field === "withShipping" && !value) {
        setFormData((prev) => ({
          ...prev,
          shippingMethod: "",
          shippingMethodId: "",
          shippingCost: "",
        }));
      }

      // When shipping method changes, update the cost
      if (field === "shippingMethod" && value) {
        const selectedCost = allShippingCosts.find(
          (sc) => sc.id.toString() === value,
        );
        if (selectedCost) {
          setFormData((prev) => ({
            ...prev,
            shippingCost: selectedCost.cost.toString(),
            shippingMethodId: selectedCost.shippingMethodId.toString(),
          }));
        }
      }

      // Reset child fields when parent location changes
      if (field === "countryId") {
        setFormData((prev) => ({
          ...prev,
          stateId: "",
          cityId: "",
          neighborhoodId: "",
        }));
      }
      if (field === "stateId") {
        setFormData((prev) => ({ ...prev, cityId: "", neighborhoodId: "" }));
      }
      if (field === "cityId") {
        setFormData((prev) => ({ ...prev, neighborhoodId: "" }));
      }
    },
    [allShippingCosts, salesData?.documentTypes],
  );

  const applyClientPrefill = useCallback(
    (values: ClientPrefill) => {
      if (orderId) return;
      const previous = clientPrefillRef.current;
      clientPrefillRef.current = values;
      setFormData((prev) =>
        mergeClientPrefill(prev, CLIENT_PREFILL_FIELDS, values, previous),
      );
    },
    [orderId],
  );

  // Handle anonymous purchase toggle
  const handleAnonymousToggle = useCallback(async (checked: boolean) => {
    setIsAnonymousPurchase(checked);
    if (checked) {
      // Fetch the anonymous account name (document_type_id=0, document_number=' ')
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
      setFormData(prev => ({
        ...prev,
        documentType: "",
        documentNumber: "",
        customerName: anonymousName,
        customerLastname: "",
        customerLastname2: "",
      }));
      setClientFound(false);
      setCustomerUserId(null);
      setCustomerAccountId(null);
      setAppliedRules([]);
      setCartGifts([]);
      setClientHasTenantReference(false);
      setClientTenantReference(null);
      setClientWithoutNeura(false);
      setIsConsignment(false);
      applyClientPrefill({});
    }
  }, [applyClientPrefill]);

  // Handle consignment toggle
  const handleConsignmentToggle = useCallback((checked: boolean) => {
    setIsConsignment(checked);
  }, []);

  // Send consignment to franchisee via external API
  const handleSendToFranchisee = useCallback(async () => {
    if (!orderId || sendingToFranchisee || sendedToFranchiseBy) {
      return;
    }

    setSendingToFranchisee(true);

    const secret = import.meta.env.VITE_CONSIGNMENT_API_SECRET as string;
    if (!secret) {
      toast({
        title: "Error",
        description: "No se encontró el secret de consignación (VITE_CONSIGNMENT_API_SECRET)",
        variant: "destructive",
      });
      setSendingToFranchisee(false);
      return;
    }

    if (!clientTenantReference) {
      toast({
        title: "Error",
        description: "No se encontró el payload del franquiciado (tenant_reference)",
        variant: "destructive",
      });
      setSendingToFranchisee(false);
      return;
    }

    // Generate HMAC token: base64url(payload) + "." + hex(HMAC-SHA256(payload_base64url, secret))
    let apiKey: string;
    let currentUserId: string;
    try {
      // Get current logged-in user's document info
      // El usuario sale del AuthProvider: auth.getUser() era un round-trip a
      // /auth/v1/user para leer un id que ya está en memoria.
      if (!user) throw new Error("Usuario no autenticado");
      currentUserId = user.id;

      const companyDocumentNumber = await getParameter("CompanyDocumentNumber");
      if (!companyDocumentNumber) throw new Error("No se encontró el parámetro CompanyDocumentNumber");

      const companyDocumentType = await getParameter("CompanyDocumentType");
      if (!companyDocumentType) throw new Error("No se encontró el parámetro CompanyDocumentType");

      // Build payload
      const payload = {
        tenant_code: clientTenantReference.trim(),
        supplier_document_type: companyDocumentType.trim(),
        supplier_document_number: companyDocumentNumber.trim(),
        user_document_type: companyDocumentType.trim(),
        user_document_number: companyDocumentNumber.trim(),
      };

      // base64url encode the canonical JSON
      const payloadStr = JSON.stringify(payload);
      const payloadBytes = new TextEncoder().encode(payloadStr);
      const payloadBase64 = btoa(String.fromCharCode(...payloadBytes))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

      // Sign with HMAC-SHA256
      const cryptoKey = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"],
      );
      const signatureBuffer = await crypto.subtle.sign(
        "HMAC",
        cryptoKey,
        new TextEncoder().encode(payloadBase64),
      );
      const signatureHex = Array.from(new Uint8Array(signatureBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      apiKey = `${payloadBase64}.${signatureHex}`;
    } catch (e) {
      console.error("Error generando token de consignación:", e);
      toastError(e, "No se pudo generar el token de autenticación");
      setSendingToFranchisee(false);
      return;
    }

    const now = new Date();
    const monthYear = now.toLocaleDateString("es-PE", { month: "long", year: "numeric", timeZone: LIMA_TIME_ZONE });

    let franchiseProductsPayload: {
      products: Array<{
        sku: string;
        quantity: number;
        unit_price: number;
        description: string;
      }>;
      ovtk_products: Record<string, unknown>;
    };

    try {
      const data = await invokeFunction(
        "get-products-for-send-to-franchise",
        {
          body: { order_id: Number(orderId) },
        },
      );

      franchiseProductsPayload = {
        products: data.data.products ?? [],
        ovtk_products: data.data.ovtk_products ?? {},
      };

      if (franchiseProductsPayload.products.length === 0) {
        throw new Error("No se encontraron productos para enviar al franquiciado");
      }
    } catch (e) {
      console.error("Error obteniendo productos para franquiciado:", e);
      toastError(e, "No se pudo obtener la información de productos para el franquiciado");
      setSendingToFranchisee(false);
      return;
    }

    const body = {
      warehouse_code: userWarehouseCode || `WH-${userWarehouseId}`,
      description: `Envío consignación ${monthYear}`,
      reference: `NEURA-VENTA-${orderId ?? "NUEVA"}`,
      sale_code: orderId ? `${orderId}` : `${Date.now()}`,
      products: franchiseProductsPayload.products,
      ovtk_products: franchiseProductsPayload.ovtk_products,
    };

    try {
      const fchUrl = import.meta.env.VITE_FCH_URL as string;
      const response = await fetch(
        // API de franquiciados (otro repo, auth por x-api-key): no es una edge
        // function de neura-backend, así que no pasa por el chokepoint.
        // eslint-disable-next-line no-restricted-syntax
        `${fchUrl}/functions/v1/create-consignment-intake`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
          },
          body: JSON.stringify(body),
        },
      );

      if (!response.ok) {
        const errText = await response.text();
        console.error("Error response from franchisee API:", errText);

        // Los 422 de create-consignment-intake son datos que faltan en el ERP
        // de franquiciados (tenant, proveedor/usuario Overtake, almacén,
        // SKUs): se dice cuál en vez de un "Error 422" a secas.
        const intakeError = franchiseIntakeErrorToast(response.status, errText);
        if (intakeError) {
          toast({ ...intakeError, variant: "destructive" });
          return;
        }

        throw new Error(`Error ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        const sentAt = new Date().toISOString();
        const { error: updateError } = await supabase
          .from("orders")
          .update({
            sended_to_franchise_at: sentAt,
            sended_to_franchise_by: currentUserId,
          })
          .eq("id", Number(orderId))
          .is("sended_to_franchise_by", null);

        if (updateError) {
          console.error("Error marking order as sent to franchisee:", updateError);
          toast({
            title: "Consignación enviada",
            description: "Se envió al franquiciado, pero no se pudo marcar la venta como enviada.",
            variant: "destructive",
          });
          return;
        }

        setSendedToFranchiseAt(sentAt);
        setSendedToFranchiseBy(currentUserId);
        // La API de franquiciados devuelve `warnings` cuando algún SKU se
        // ingresó sin talla. No aborta el envío, pero callarlo es lo que dejó
        // catálogos enteros con las variaciones indistinguibles: se muestra.
        const warnings: string[] = Array.isArray(result.warnings) ? result.warnings : [];

        if (warnings.length > 0) {
          console.warn("Avisos del envío a franquiciado:", warnings);
          const shown = warnings.slice(0, 3).join(" · ");
          const rest = warnings.length > 3 ? ` (y ${warnings.length - 3} más)` : "";
          toast({
            title: "Consignación enviada con avisos",
            description: `${shown}${rest}`,
            variant: "destructive",
          });
        } else {
          toast({
            title: "Consignación enviada",
            description: "El envío al franquiciado se realizó correctamente",
            variant: "success",
          });
        }
      } else {
        throw new Error("La respuesta no fue exitosa");
      }
    } catch (error) {
      console.error("Error enviando a franquiciado:", error);
      toastError(error, "No se pudo enviar la consignación al franquiciado. Intente nuevamente.", "Error al enviar");
    } finally {
      setSendingToFranchisee(false);
    }
  }, [clientTenantReference, orderId, products, sendingToFranchisee, sendedToFranchiseBy, toast, userWarehouseCode, userWarehouseId]);

  // Handle stock type change - clears selected variation to ensure consistency
  const handleStockTypeChange = useCallback((value: string) => {
    setSelectedStockTypeId(value);
    setSelectedVariation(null);
  }, []);

  // Handle current payment changes
  const handlePaymentChange = useCallback(
    (field: keyof SalePayment, value: string) => {
      if (field === "paymentMethodId") {
        // When payment method changes, auto-assign businessAccountId if non-zero
        const method = filteredPaymentMethods.find((pm) => pm.id.toString() === value);
        const autoAccountId = method?.businessAccountId && method.businessAccountId !== 0
          ? method.businessAccountId.toString()
          : "";
        setCurrentPayment((prev) => ({ ...prev, paymentMethodId: value, businessAccountId: autoAccountId }));
      } else {
        setCurrentPayment((prev) => ({ ...prev, [field]: value }));
      }
    },
    [filteredPaymentMethods],
  );

  // Handle voucher file selection (agrega un comprobante, hasta MAX_VOUCHERS)
  const handleVoucherSelect = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setCurrentPayment((prev) => {
        if (voucherCount(prev) >= MAX_VOUCHERS) return prev;
        return {
          ...prev,
          voucherFiles: [...(prev.voucherFiles ?? []), file],
          voucherPreviews: [...(prev.voucherPreviews ?? []), reader.result as string],
        };
      });
    };
    reader.readAsDataURL(file);
  }, []);

  // Remove a voucher by display index (existentes primero, luego archivos nuevos)
  const removeVoucher = useCallback((displayIndex: number) => {
    setCurrentPayment((prev) => {
      const urls = prev.voucherUrls ?? [];
      if (displayIndex < urls.length) {
        return { ...prev, voucherUrls: urls.filter((_, i) => i !== displayIndex) };
      }
      const fileIndex = displayIndex - urls.length;
      return {
        ...prev,
        voucherFiles: (prev.voucherFiles ?? []).filter((_, i) => i !== fileIndex),
        voucherPreviews: (prev.voucherPreviews ?? []).filter((_, i) => i !== fileIndex),
      };
    });
  }, []);

  // Handle voucher file selection for an already-saved payment in the list
  const handleExistingPaymentVoucherSelect = useCallback((paymentId: string, file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setPayments((prev) =>
        prev.map((p) => {
          if (p.id !== paymentId) return p;
          if (voucherCount(p) >= MAX_VOUCHERS) return p;
          return {
            ...p,
            voucherFiles: [...(p.voucherFiles ?? []), file],
            voucherPreviews: [...(p.voucherPreviews ?? []), reader.result as string],
          };
        }),
      );
    };
    reader.readAsDataURL(file);
  }, []);

  // Remove a voucher from an already-saved payment by display index
  const removeExistingPaymentVoucher = useCallback((paymentId: string, displayIndex: number) => {
    setPayments((prev) =>
      prev.map((p) => {
        if (p.id !== paymentId) return p;
        const urls = p.voucherUrls ?? [];
        if (displayIndex < urls.length) {
          return { ...p, voucherUrls: urls.filter((_, i) => i !== displayIndex) };
        }
        const fileIndex = displayIndex - urls.length;
        return {
          ...p,
          voucherFiles: (p.voucherFiles ?? []).filter((_, i) => i !== fileIndex),
          voucherPreviews: (p.voucherPreviews ?? []).filter((_, i) => i !== fileIndex),
        };
      }),
    );
  }, []);

  // Check if selected payment method needs manual business account selection (for payments)
  const needsBusinessAccountSelect = useMemo(() => {
    if (!currentPayment.paymentMethodId) return false;
    const method = filteredPaymentMethods.find(
      (pm) => pm.id.toString() === currentPayment.paymentMethodId
    );
    return method?.businessAccountId === 0 || method?.businessAccountId === null;
  }, [currentPayment.paymentMethodId, filteredPaymentMethods]);

  // Check if selected payment method needs manual business account selection (for change entries)
  const needsChangeBusinessAccountSelect = useMemo(() => {
    if (!currentChangeEntry.paymentMethodId) return false;
    const method = filteredPaymentMethods.find(
      (pm) => pm.id.toString() === currentChangeEntry.paymentMethodId
    );
    return method?.businessAccountId === 0 || method?.businessAccountId === null;
  }, [currentChangeEntry.paymentMethodId, filteredPaymentMethods]);

  // Add payment to list
  const addPayment = useCallback(() => {
    if (!currentPayment.paymentMethodId || !currentPayment.amount) {
      toast({
        title: "Error",
        description: "Seleccione método de pago y monto",
        variant: "destructive",
      });
      return;
    }

    // Validate business account selection when needed
    if (needsBusinessAccountSelect && !currentPayment.businessAccountId) {
      toast({
        title: "Error",
        description: "Seleccione una cuenta de destino para este método de pago",
        variant: "destructive",
      });
      return;
    }

    const amount = parseFloat(currentPayment.amount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Monto inválido",
        description: "El monto del pago debe ser mayor a cero",
        variant: "destructive",
      });
      return;
    }

    setPayments((prev) => [
      ...prev,
      { ...currentPayment, id: crypto.randomUUID(), completed: true, updated_by: user?.id ?? null },
    ]);
    setCurrentPayment(createEmptyPayment());
  }, [currentPayment, toast, needsBusinessAccountSelect]);

  // Remove payment from list
  const removePayment = useCallback((paymentId: string) => {
    setPayments((prev) => prev.filter((p) => p.id !== paymentId));
  }, []);

  // Update payment in list
  const updatePaymentInList = useCallback(
    (paymentId: string, field: keyof SalePayment, value: string) => {
      setPayments((prev) =>
        prev.map((p) => (p.id === paymentId ? { ...p, [field]: value } : p)),
      );
    },
    [],
  );

  // Handle change entry field changes
  const handleChangeEntryChange = useCallback(
    (field: keyof SalePayment, value: string) => {
      if (field === "paymentMethodId") {
        const method = filteredPaymentMethods.find((pm) => pm.id.toString() === value);
        const autoAccountId = method?.businessAccountId && method.businessAccountId !== 0
          ? method.businessAccountId.toString()
          : "";
        setCurrentChangeEntry((prev) => ({ ...prev, paymentMethodId: value, businessAccountId: autoAccountId }));
      } else {
        setCurrentChangeEntry((prev) => ({ ...prev, [field]: value }));
      }
    },
    [filteredPaymentMethods],
  );

  // Handle change entry voucher (agrega un comprobante, hasta MAX_VOUCHERS)
  const handleChangeVoucherSelect = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setCurrentChangeEntry((prev) => {
        if (voucherCount(prev) >= MAX_VOUCHERS) return prev;
        return {
          ...prev,
          voucherFiles: [...(prev.voucherFiles ?? []), file],
          voucherPreviews: [...(prev.voucherPreviews ?? []), reader.result as string],
        };
      });
    };
    reader.readAsDataURL(file);
  }, []);

  const removeChangeVoucher = useCallback((displayIndex: number) => {
    setCurrentChangeEntry((prev) => {
      const urls = prev.voucherUrls ?? [];
      if (displayIndex < urls.length) {
        return { ...prev, voucherUrls: urls.filter((_, i) => i !== displayIndex) };
      }
      const fileIndex = displayIndex - urls.length;
      return {
        ...prev,
        voucherFiles: (prev.voucherFiles ?? []).filter((_, i) => i !== fileIndex),
        voucherPreviews: (prev.voucherPreviews ?? []).filter((_, i) => i !== fileIndex),
      };
    });
  }, []);

  // Add change entry to list
  const addChangeEntry = useCallback(() => {
    if (!currentChangeEntry.paymentMethodId || !currentChangeEntry.amount) {
      toast({
        title: "Error",
        description: "Seleccione método de pago y monto para el vuelto",
        variant: "destructive",
      });
      return;
    }

    if (needsChangeBusinessAccountSelect && !currentChangeEntry.businessAccountId) {
      toast({
        title: "Error",
        description: "Seleccione una cuenta de origen para el vuelto",
        variant: "destructive",
      });
      return;
    }

    const amount = parseFloat(currentChangeEntry.amount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Monto inválido",
        description: "El monto del vuelto debe ser mayor a cero",
        variant: "destructive",
      });
      return;
    }

    // Validate total change entries don't exceed calculated change
    const existingChangeTotal = changeEntries.reduce(
      (acc, entry) => acc + (parseFloat(entry.amount) || 0), 0
    );
    // We need to compute changeAmount here (totalPaid - total)
    const totalPaid = payments
      .filter((p) => p.paymentMethodId && p.amount)
      .reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
    const calculatedChange = totalPaid - total;

    if (existingChangeTotal + amount > calculatedChange) {
      toast({
        title: "Monto excedido",
        description: "El vuelto total no puede superar el vuelto calculado",
        variant: "destructive",
      });
      return;
    }

    setChangeEntries((prev) => [
      ...prev,
      { ...currentChangeEntry, id: crypto.randomUUID() },
    ]);
    setCurrentChangeEntry(createEmptyPayment());
  }, [currentChangeEntry, toast, needsChangeBusinessAccountSelect, changeEntries, payments, total]);

  // Remove change entry
  const removeChangeEntry = useCallback((entryId: string) => {
    setChangeEntries((prev) => prev.filter((e) => e.id !== entryId));
  }, []);

  // Search client by document
  const handleSearchClient = useCallback(
    async (overrideDocumentType?: string) => {
      const docType = overrideDocumentType || formData.documentType;
      if (!docType || !formData.documentNumber) return;

      setSearchingClient(true);
      try {
        // First, search in accounts table
        const data = await searchClientByDocument(
          parseInt(docType),
          formData.documentNumber,
        );
        const client = adaptClientSearchResult(data);

        if (client) {
          // Client exists in database
          setClientFound(true);
          setIsExistingClient(true); // Found in accounts table
          setFormData((prev) => ({
            ...prev,
            customerName: client.name,
            customerLastname: client.lastName,
            customerLastname2: client.lastName2 || "",
          }));
          // Obtener UID y datos de contacto del cliente desde profiles
          const profileData = await getClientProfile(client.id);
          setCustomerUserId(profileData?.UID ?? null);
          setCustomerAccountId(client.id);
          setClientHasTenantReference(data?.tenant_reference != null);
          setClientTenantReference(data?.tenant_reference ?? null);
          setClientWithoutNeura(data?.franchise_without_neura === true);
          if (data?.tenant_reference == null) setIsConsignment(false);
          applyClientPrefill({
            email: client.email ?? "",
            ...adaptClientContact(profileData),
          });
        } else {
          applyClientPrefill({});
          setIsExistingClient(false); // Not in accounts table
          setClientHasTenantReference(false);
          setClientTenantReference(null);
          setClientWithoutNeura(false);
          setIsConsignment(false);
          // Client not found - check document type code
          const selectedDocType = salesData?.documentTypes.find(
            (dt) => dt.id.toString() === docType,
          );
          const docTypeCode = selectedDocType?.code?.toUpperCase();

          if (docTypeCode === "DNI" || docTypeCode === "RUC") {
            // Query external API for DNI/RUC
            try {
              const lookupResult = await lookupDocument(
                docTypeCode,
                formData.documentNumber,
              );

              if (lookupResult?.found) {
                setClientFound(true); // Lock fields when data found from external API

                // Check if persona jurídica (RUC) - use razón social
                if (docTypeCode === "RUC") {
                  setFormData((prev) => ({
                    ...prev,
                    customerName:
                      lookupResult.razonSocial || lookupResult.nombres || "",
                    customerLastname: "",
                    customerLastname2: "",
                  }));
                } else {
                  // Persona natural (DNI) - use nombres y apellidos
                  setFormData((prev) => ({
                    ...prev,
                    customerName: lookupResult.nombres || "",
                    customerLastname: lookupResult.apellidoPaterno || "",
                    customerLastname2: lookupResult.apellidoMaterno || "",
                  }));
                }
                toast({
                  title: "Datos encontrados",
                  description:
                    docTypeCode === "RUC"
                      ? "Se encontraron datos de la empresa en SUNAT"
                      : "Se encontraron datos del documento en RENIEC",
                  variant: "success",
                });
              } else {
                // DNI/RUC not found in external API
                setClientFound(false);
                setFormData((prev) => ({
                  ...prev,
                  customerName: "",
                  customerLastname: "",
                  customerLastname2: "",
                }));
                toast({
                  title: "Documento no encontrado",
                  description: "No se encontraron datos para este documento",
                  variant: "destructive",
                });
              }
            } catch (lookupError) {
              console.error("Error looking up document:", lookupError);
              // On API error, still allow manual input
              setClientFound(false);
              setFormData((prev) => ({
                ...prev,
                customerName: "",
                customerLastname: "",
                customerLastname2: "",
              }));
              toastError(lookupError, "No se pudo consultar el documento. Ingrese los datos manualmente.", "Error de consulta");
            }
          } else {
            // Other document types (Passport, etc.) - enable manual input
            setClientFound(false);
            setFormData((prev) => ({
              ...prev,
              customerName: "",
              customerLastname: "",
              customerLastname2: "",
            }));
          }
        }
      } catch (error) {
        console.error("Error searching client:", error);
        toastError(error, "No se pudo buscar el cliente");
      } finally {
        setSearchingClient(false);
      }
    },
    [
      formData.documentType,
      formData.documentNumber,
      salesData?.documentTypes,
      toast,
      applyClientPrefill,
    ],
  );

  // Add product to list - returns info about whether product was added or already existed
  const addProduct = useCallback((
    variationArg?: ProductVariation,
  ): { added: boolean; existingIndex?: number } => {
    const variation = variationArg ?? selectedVariation;
    if (!variation) {
      toast({
        title: "Error",
        description: "Seleccione una variación",
        variant: "destructive",
      });
      return { added: false };
    }

    if (!selectedStockTypeId) {
      toast({
        title: "Error",
        description: "Seleccione un tipo de inventario",
        variant: "destructive",
      });
      return { added: false };
    }

    // Check if product with same variation AND same stock type already exists
    const existingIndex = products.findIndex(
      (p) =>
        p.variationId === variation.id &&
        p.stockTypeId === parseInt(selectedStockTypeId),
    );

    if (existingIndex !== -1) {
      setProducts((prev) => {
        const updated = [...prev];
        const existing = updated[existingIndex];
        const newQuantity = Math.min(existing.quantity + 1, existing.maxStock);
        updated[existingIndex] = { ...existing, quantity: newQuantity };
        return updated;
      });
      // Navigate to the page containing the existing product
      setProductsTablePage(Math.floor(existingIndex / productsTableSize) + 1);
      return { added: false, existingIndex };
    }

    // Validate stock is greater than 0
    const availableStock = variation.stock || 0;
    if (availableStock <= 0) {
      toast({
        title: "Sin stock",
        description:
          "Este producto no tiene stock disponible para el tipo de inventario seleccionado",
        variant: "destructive",
      });
      return { added: false };
    }

    // Find price for selected price list
    const priceListId = formData.priceListId
      ? parseInt(formData.priceListId)
      : null;
    const priceEntry = priceListId
      ? variation.prices.find((p) => p.priceListId === priceListId)
      : variation.prices[0];

    const price = priceEntry?.salePrice || priceEntry?.price || 0;
    const termsNames = variation.terms.map((t) => t.name).join(" / ");

    // Get stock type name
    const stockTypeName =
      salesData?.stockTypes?.find(
        (st) => st.id === parseInt(selectedStockTypeId),
      )?.name || "";

    setProducts((prev) => [
      {
        variationId: variation.id,
        productId: variation.productId,
        productName: variation.productTitle,
        variationName: termsNames || variation.sku,
        sku: variation.sku,
        quantity: 1,
        price,
        originalPrice: price,
        discountAmount: 0,
        stockTypeId: parseInt(selectedStockTypeId),
        stockTypeName,
        maxStock: availableStock,
        imageUrl: variation.imageUrl || null,
      },
      ...prev,
    ]);

    setProductsTablePage(1);
    setSelectedVariation(null);
    return { added: true };
  }, [selectedVariation, formData.priceListId, selectedStockTypeId, products, productsTableSize, salesData?.stockTypes, toast]);

  const handleBarcodeScan = useCallback(
    async (code: string) => {
      const q = code.trim();
      if (!q || !userWarehouseId) return false;

      try {
        const result = await fetchSaleProducts({
          page: 1,
          size: 10,
          search: q,
          stockTypeId: selectedStockTypeId
            ? parseInt(selectedStockTypeId)
            : undefined,
          warehouseId: userWarehouseId,
        });
        const raw = result.data || [];
        const match = findExactScanMatch(q, raw);

        if (match) {
          const variation: ProductVariation = {
            id: match.variationId,
            sku: match.sku,
            productId: match.productId,
            productTitle: match.productTitle,
            imageUrl: match.imageUrl ?? null,
            stock: match.stock ?? 0,
            terms: match.terms,
            prices: (match.prices || []).map((pr) => ({
              priceListId: pr.price_list_id,
              price: pr.price,
              salePrice: pr.sale_price,
            })),
          };
          addProduct(variation);
          setSelectedVariation(null);
          return true;
        }
        // Sin coincidencia exacta: el selector conserva el texto tipeado y su
        // propia búsqueda debounced muestra los candidatos para elegir a mano.
        return false;
      } catch (error) {
        console.error("Error scanning product:", error);
        return false;
      }
    },
    [userWarehouseId, selectedStockTypeId, addProduct],
  );

  // Remove product from list
  const removeProduct = useCallback((index: number) => {
    setProducts((prev) => {
      const next = prev.filter((_, i) => i !== index);
      const maxPage = Math.max(1, Math.ceil(next.length / productsTableSize));
      setProductsTablePage((p) => Math.min(p, maxPage));
      return next;
    });
  }, [productsTableSize]);

  // Update product in list
  const updateProduct = useCallback(
    (index: number, field: keyof SaleProduct, value: any) => {
      setProducts((prev) => {
        const updated = [...prev];
        const product = updated[index];

        // For quantity, allow 0 temporarily (for editing), but clamp to maxStock
        if (field === "quantity") {
          const newQuantity = Math.min(Math.max(0, value), product.maxStock);
          updated[index] = { ...product, quantity: newQuantity };
        } else if (field === "discountAmount") {
          updated[index] = { ...product, discountAmount: value, discountPercent: null };
        } else if (field === "discountPercent") {
          // S-379: null vuelve a soles y conserva el monto ya calculado.
          updated[index] =
            value === null
              ? { ...product, discountPercent: null }
              : withPercentDiscount({ ...product, discountPercent: clampPercent(value) });
        } else {
          // Un precio editado a mano recalcula el descuento en %.
          updated[index] = withPercentDiscount({
            ...product,
            [field]: value,
            ...(field === "price" ? { manualPrice: true } : {}),
          });
        }

        return updated;
      });
    },
    [],
  );

  // Load notes from DB for an existing order
  const loadNotesFromDB = async (orderIdNum: number) => {
    try {
      const { data: orderNotes, error } = await (supabase as any)
        .from("order_notes")
        .select("note_id")
        .eq("order_id", orderIdNum);

      if (error) throw error;

      if (orderNotes && orderNotes.length > 0) {
        const noteIds = orderNotes.map((on: any) => on.note_id);
        const { data: notesData, error: notesError } = await (supabase as any)
          .from("notes")
          .select(`
            *,
            profiles:user_id (
              account_id,
              accounts:account_id (
                name,
                last_name
              )
            )
          `)
          .in("id", noteIds)
          .order("created_at", { ascending: true });

        if (notesError) throw notesError;

        const loadedNotes: LocalNote[] = (notesData || []).map((note: any) => ({
          id: note.id.toString(),
          message: note.message || "",
          imagePreview: note.image_url || undefined,
          createdAt: new Date(note.created_at),
          userName: note.profiles?.accounts
            ? `${note.profiles.accounts.name || ""} ${note.profiles.accounts.last_name || ""}`.trim()
            : "Usuario",
        }));

        setNotes(loadedNotes);
      } else {
        setNotes([]);
      }
    } catch (error) {
      console.error("Error loading notes:", error);
    }
  };

  // Add a note to the list (chat-style)
  const addNote = useCallback(async () => {
    if (!newNoteText.trim() && !noteImageFile) {
      return;
    }

    // If editing (orderId exists), save directly to DB
    if (orderId) {
      try {
        const orderIdNum = parseInt(orderId);

        // 1. Insert note
        const { data: noteData, error: noteError } = await supabase
          .from("notes")
          .insert({ message: newNoteText.trim() || "Archivo adjunto" })
          .select()
          .single();

        if (noteError) throw noteError;

        // 2. Upload image if exists
        if (noteImageFile && noteData) {
          const imageUrl = await uploadNoteImage(orderIdNum, noteData.id, noteImageFile);
          await supabase
            .from("notes")
            .update({ image_url: imageUrl })
            .eq("id", noteData.id);
        }

        // 3. Link note to order
        const { error: linkError } = await (supabase as any)
          .from("order_notes")
          .insert({ order_id: orderIdNum, note_id: noteData.id });

        if (linkError) throw linkError;

        // 4. Reload notes from DB
        await loadNotesFromDB(orderIdNum);

        setNewNoteText("");
        setNoteImageFile(null);
        setNoteImagePreview(null);

        toast({
          title: "Nota guardada",
          description: "La nota se ha guardado correctamente",
          variant: "success",
        });
      } catch (error) {
        console.error("Error saving note:", error);
        toastError(error, "No se pudo guardar la nota");
      }
      return;
    }

    // If creating (no orderId), store locally
    const newNote: LocalNote = {
      id: crypto.randomUUID(),
      message: newNoteText.trim(),
      imageFile: noteImageFile || undefined,
      imagePreview: noteImagePreview || undefined,
      createdAt: new Date(),
      userName: "Usuario",
    };

    setNotes((prev) => [...prev, newNote]);
    setNewNoteText("");
    setNoteImageFile(null);
    setNoteImagePreview(null);
  }, [newNoteText, noteImageFile, noteImagePreview, orderId, toast]);

  // Remove a note from the list
  const removeNote = useCallback((noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  }, []);

  // Handle note image selection
  const handleNoteImageSelect = useCallback((file: File) => {
    setNoteImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setNoteImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  }, []);

  // Remove selected note image
  const removeNoteImage = useCallback(() => {
    setNoteImageFile(null);
    setNoteImagePreview(null);
  }, []);

  // Confirm a payment by updating completed=true in DB and in local state
  const confirmPayment = useCallback(async (paymentId: string): Promise<void> => {
    try {
      const { error } = await (supabase as any)
        .from("order_payment")
        .update({ completed: true, updated_by: user?.id })
        .eq("id", paymentId);
      if (error) throw error;
      setPayments((prev) =>
        prev.map((p) => (p.dbId?.toString() === paymentId ? { ...p, completed: true, updated_by: user?.id ?? null } : p)),
      );
      toast({
        title: "Pago confirmado",
        description: "El pago ha sido confirmado correctamente",
        variant: "success",
      });
    } catch (err) {
      console.error("Error confirming payment:", err);
      toastError(err, "No se pudo confirmar el pago");
      throw err;
    }
  }, [toast]);

  // Order discount CRUD
  // S-379: con `percent` (con signo) el monto se recalcula al cambiar el subtotal.
  const addOrderDiscount = useCallback((name: string, amount: number, percent?: number) => {
    setOrderDiscounts((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name,
        amount,
        code: "CUSTOM",
        ...(percent != null ? { percent } : {}),
      },
    ]);
  }, []);

  const removeOrderDiscount = useCallback((id: string) => {
    setOrderDiscounts((prev) => prev.filter((d) => d.id !== id));
  }, []);

  // Computed: products with their original index, filtered by the table search query
  const filteredTableProducts = useMemo(() => {
    const indexed = products.map((product, originalIndex) => ({ product, originalIndex }));
    const query = productsTableSearchQuery.trim().toLowerCase();
    if (!query) return indexed;
    return indexed.filter(({ product }) =>
      product.productName.toLowerCase().includes(query) ||
      product.variationName.toLowerCase().includes(query) ||
      product.sku.toLowerCase().includes(query),
    );
  }, [products, productsTableSearchQuery]);

  // Computed: paginated slice of (filtered) products for the table
  const paginatedTableProducts = useMemo(() => {
    const start = (productsTablePage - 1) * productsTableSize;
    return filteredTableProducts.slice(start, start + productsTableSize);
  }, [filteredTableProducts, productsTablePage, productsTableSize]);

  const productsTablePagination = useMemo(() => ({
    p_page: productsTablePage,
    p_size: productsTableSize,
    total: filteredTableProducts.length,
  }), [productsTablePage, productsTableSize, filteredTableProducts.length]);

  const handleProductsTablePageChange = useCallback((page: number) => {
    setProductsTablePage(page);
  }, []);

  const handleProductsTableSizeChange = useCallback((size: number) => {
    setProductsTableSize(size);
    setProductsTablePage(1);
  }, []);

  // Handle products table search query change - resets to first page
  const handleProductsTableSearchChange = useCallback((query: string) => {
    setProductsTableSearchQuery(query);
    setProductsTablePage(1);
  }, []);

  // Check if form is dirty
  const isDirty = useMemo(() => {
    if (!orderId || !originalState) return false;
    // Pending voucher uploads aren't part of the JSON snapshot (files aren't serializable),
    // so check for them separately to still unlock the save button.
    const hasPendingVoucher =
      payments.some((p) => (p.voucherFiles?.length ?? 0) > 0) ||
      changeEntries.some((c) => (c.voucherFiles?.length ?? 0) > 0);
    if (hasPendingVoucher) return true;
    return serializeSale({
      formData,
      products,
      payments,
      changeEntries,
      orderSituation,
      orderDiscounts,
    }) !== originalState;
  }, [formData, products, payments, changeEntries, orderSituation, orderDiscounts, orderId, originalState]);

  // Build and send changed products via change-order-products edge function
  const createCAMReturn = async (orderIdNum: number) => {
    // Products that were reduced or fully removed
    const returnedProducts = originalProducts
      .filter((orig) => {
        const current = products.find(
          (p) => p.variationId === orig.variationId && p.stockTypeId === orig.stockTypeId,
        );
        return (current ? current.quantity : 0) < orig.quantity;
      })
      .map((orig) => {
        const current = products.find(
          (p) => p.variationId === orig.variationId && p.stockTypeId === orig.stockTypeId,
        );
        return {
          product_variation_id: orig.variationId,
          quantity: orig.quantity - (current ? current.quantity : 0),
          product_amount: orig.price,
          stock_type_id: orig.stockTypeId,
        };
      });

    // Products that were increased or newly added
    const exchangedProducts = products
      .filter((p) => !p.isGift)
      .filter((p) => {
        const orig = originalProducts.find(
          (o) => o.variationId === p.variationId && o.stockTypeId === p.stockTypeId,
        );
        return !orig || p.quantity > orig.quantity;
      })
      .map((p) => {
        const orig = originalProducts.find(
          (o) => o.variationId === p.variationId && o.stockTypeId === p.stockTypeId,
        );
        return {
          product_variation_id: p.variationId,
          quantity: orig ? p.quantity - orig.quantity : p.quantity,
          product_amount: p.price,
          stock_type_id: p.stockTypeId,
        };
      });

    const allChangedProducts = [...returnedProducts, ...exchangedProducts];
    if (allChangedProducts.length === 0) return;

    const { data: branchData } = await supabase
      .from("branches")
      .select("id")
      .eq("warehouse_id", userWarehouseId!)
      .neq("name", "")
      .single();

    await changeOrderProducts({
      order_id: orderIdNum,
      customer_document_number: formData.documentNumber || "",
      customer_document_type_id: formData.documentType ? parseInt(formData.documentType) : 0,
      order_situation_id: parseInt(orderSituation),
      branch_id: branchData?.id ?? 1,
      warehouse_id: userWarehouseId!,
      return_products: allChangedProducts,
    });
  };

  // Validaciones previas a guardar (avisa con toast y devuelve false si falta algo).
  const validateSale = (): boolean => {
    if (products.length === 0) {
      toast({
        title: "Error",
        description: "Agregue al menos un producto",
        variant: "destructive",
      });
      return false;
    }

    if (!orderSituation) {
      toast({
        title: "Error",
        description: "Seleccione un estado para el pedido",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.saleType) {
      toast({
        title: "Error",
        description: "Seleccione un canal de venta",
        variant: "destructive",
      });
      return false;
    }

    // Cupón aplicado que el motor aún no confirmó: guardar ahora lo dejaría sin
    // registrar su uso.
    if (!orderId && couponCode && !couponDiscountId) {
      toast({
        title: "Error",
        description: COUPON_PENDING_MESSAGE,
        variant: "destructive",
      });
      return false;
    }
    return true;
  };

  // Guarda la venta (crea o actualiza, comprobantes y situación) y devuelve su id.
  // No recarga ni navega: eso lo decide quien la llama. Los errores se propagan.
  const persistSale = async (): Promise<number | null> => {
        const orderData = {
          documentType: isAnonymousPurchase ? "0" : formData.documentType,
          documentNumber: isAnonymousPurchase ? " " : formData.documentNumber,
          customerName: formData.customerName || null,
          customerLastname: isAnonymousPurchase ? null : formData.customerLastname,
          customerLastname2: isAnonymousPurchase ? null : (formData.customerLastname2 || null),
          email: formData.email || null,
          phone: formData.phone || null,
          phoneWhatsapp: formData.phoneWhatsapp || null,
          saleType: formData.saleType,
          priceListId: formData.priceListId || null,
          shippingMethod: (formData.withShipping && formData.shippingMethod) || null,
          shippingMethodId:
            formData.withShipping && formData.shippingMethodId
              ? parseInt(formData.shippingMethodId)
              : null,
          // null = sin envío; 0 = envío gratis
          shippingCost: formData.withShipping
            ? parseFloat(formData.shippingCost) || 0
            : null,
          countryId: (formData.withShipping && formData.countryId) || null,
          stateId: (formData.withShipping && formData.stateId) || null,
          cityId: (formData.withShipping && formData.cityId) || null,
          neighborhoodId: (formData.withShipping && formData.neighborhoodId) || null,
          address: (formData.withShipping && formData.address) || null,
          addressReference: (formData.withShipping && formData.addressReference) || null,
          receptionPerson: (formData.withShipping && formData.receptionPerson) || null,
          receptionPhone: (formData.withShipping && formData.receptionPhone) || null,
          withShipping: formData.withShipping,
          employeeSale: formData.employeeSale,
          notes: formData.notes || null,
          subtotal,
          discount: discountAmount,
          total,
          change: Math.max(0, payments
            .filter((p) => p.paymentMethodId && p.amount)
            .reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0) - total),
          isExistingClient: isAnonymousPurchase ? true : isExistingClient, // anonymous purchase always uses existing account
          // T-357: el backend inserta las lineas nuevas en el orden de este arreglo y
          // sp_get_sale_by_id_products las devuelve con ORDER BY op.id DESC. En pantalla
          // lo ultimo agregado va arriba (addProduct hace prepend), asi que hay que enviar
          // de lo mas antiguo a lo mas nuevo para que el ultimo agregado reciba el id mayor
          // y al releer la orden el orden coincida con el que se veia al editar.
          products: [...products].reverse().map((p) => ({
            variationId: p.variationId,
            quantity: p.quantity,
            price: p.price,
            discountAmount: p.discountAmount,
            stockTypeId: p.stockTypeId,
          })),
          payments: payments
            .filter((p) => p.paymentMethodId && p.amount)
            .map((p) => ({
              // dbId viaja al backend para que update-order actualice la fila exacta:
              // sin él todos los pagos llegan sin id y se emparejan por heurística.
              dbId: p.dbId ?? null,
              paymentMethodId: parseInt(p.paymentMethodId),
              amount: parseFloat(p.amount) || 0,
              date: new Date().toISOString(),
              confirmationCode: p.confirmationCode || null,
              voucherUrls: (p.voucherUrls?.length ?? 0) > 0 ? p.voucherUrls! : null,
              businessAccountId: p.businessAccountId ? parseInt(p.businessAccountId) : null,
              completed: p.completed ?? true,
              updated_by: p.updated_by ?? null,
            })),
          changeEntries: changeEntries
            .filter((e) => e.paymentMethodId && e.amount)
            .map((e) => ({
              paymentMethodId: parseInt(e.paymentMethodId),
              amount: parseFloat(e.amount) || 0,
              voucherUrls: (e.voucherUrls?.length ?? 0) > 0 ? e.voucherUrls! : null,
              businessAccountId: e.businessAccountId ? parseInt(e.businessAccountId) : null,
            })),
          initialSituationId: parseInt(orderSituation),
          isConsignment,
          couponDiscountId: !orderId && couponCode ? couponDiscountId : null,
          discounts: [
            // Custom discounts only (product discounts are saved per-unit in order_products)
            ...resolvedOrderDiscounts.map((d) => ({
              id: d.id && /^\d+$/.test(d.id) ? parseInt(d.id) : null,
              name: d.name,
              discount_amount: d.amount,
              code: d.code || "CUSTOM",
            })),
            // Reglas del motor: las persistidas viajan con su id (update-order las deja
            // intactas) y las de esta sesión con id null. También en ventas nuevas, porque
            // ya no llegan dentro de orderDiscounts; sp_create_order ignora el id e inserta.
            ...(savedPriceRules.length > 0
              ? savedPriceRules.map((r) => ({
                  id: r.id,
                  name: r.name,
                  discount_amount: r.discount_amount,
                  code: r.code,
                }))
              : []),
          ],
          // T-1158: lo que vendió y descontó cada regla, para el reporte.
          priceRuleItems,
        };

        let createdOrderId = orderId ? parseInt(orderId) : null;

        if (orderId) {
          if (isVirSituation && productsUnlocked) {
            await createCAMReturn(parseInt(orderId));
          }
          await updateOrder(parseInt(orderId), orderData);
        } else {
          const response = await createOrder(orderData);

          if (response?.order?.id) {
            createdOrderId = response.order.id;
            setCreatedOrderId(createdOrderId);
          }
        }

        // Upload vouchers to storage after order is created (hasta 3 por pago/vuelto)
        if (createdOrderId) {
          const validPayments = payments.filter(
            (p) => p.paymentMethodId && p.amount,
          );
          const validChangeEntries = changeEntries.filter(
            (e) => e.paymentMethodId && e.amount,
          );

          // Sube los archivos nuevos de una entrada y persiste [urls existentes + nuevas]
          const uploadVouchersFor = async (
            entry: SalePayment,
            orderPaymentId: number,
          ) => {
            const files = entry.voucherFiles ?? [];
            if (files.length === 0) return;
            const existing = entry.voucherUrls ?? [];
            const uploaded: string[] = [];
            for (let k = 0; k < files.length; k++) {
              try {
                const url = await uploadPaymentVoucher(
                  createdOrderId!,
                  orderPaymentId,
                  files[k],
                  existing.length + k,
                );
                uploaded.push(url);
              } catch (voucherError) {
                console.error("Error uploading voucher:", voucherError);
              }
            }
            await updatePaymentVoucherUrl(orderPaymentId, [...existing, ...uploaded]);
          };

          const hasNewFiles =
            validPayments.some((p) => (p.voucherFiles?.length ?? 0) > 0) ||
            validChangeEntries.some((e) => (e.voucherFiles?.length ?? 0) > 0);

          if (hasNewFiles) {
            // Positivos → pagos; negativos → vueltos. Ambos en orden de inserción (id asc).
            const { data: positiveRows } = await supabase
              .from("order_payment")
              .select("id")
              .eq("order_id", createdOrderId)
              .gte("amount", 0)
              .order("id", { ascending: true });
            const { data: negativeRows } = await supabase
              .from("order_payment")
              .select("id")
              .eq("order_id", createdOrderId)
              .lt("amount", 0)
              .order("id", { ascending: true });

            for (let i = 0; i < validPayments.length; i++) {
              if (!positiveRows?.[i]) continue;
              await uploadVouchersFor(validPayments[i], positiveRows[i].id);
            }
            for (let i = 0; i < validChangeEntries.length; i++) {
              if (!negativeRows?.[i]) continue;
              await uploadVouchersFor(validChangeEntries[i], negativeRows[i].id);
            }
          }
        }

        // Update order situation - only in edit mode (creation handles it in sp_create_order)
        if (orderId && orderSituation && createdOrderId) {
          await updateOrderSituation(createdOrderId, parseInt(orderSituation));
          setSavedOrderSituation(orderSituation);
        }

        return createdOrderId;
  };

  const handleSaveError = (error: unknown) => {
    console.error("Error saving sale:", error);
    const shortage = stockShortageFromError(error);
    if (shortage) {
      setStockShortage(shortage);
      return;
    }
    const couponReason = orderId ? null : couponErrorFromSave(error);
    if (couponReason) {
      // create-order no creó la venta porque el cupón ya no se puede usar. Se
      // retira (el motor recalcula sin él) y la venta queda en pantalla.
      setCouponCode(null);
      setCouponDiscountId(null);
      setCouponError(couponReason);
      toast({
        title: "Cupón retirado",
        description: couponRemovedOnSaveMessage(couponReason),
        variant: "destructive",
      });
    } else {
      toastError(error, orderId
          ? "No se pudo actualizar la venta"
          : "No se pudo crear la venta");
    }
  };

  // Handle form submission
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!validateSale()) return;

      setSaving(true);

      // Debug: Log saleType value being sent
      console.log("[CreateSale] Submitting with saleType:", formData.saleType);

      try {
        // RUM: se mide la operacion completa (varias llamadas)
        return await measure("venta_guardar", async () => {
        await persistSale();

        toast({
          title: "Éxito",
          description: orderId
            ? "Venta actualizada correctamente"
            : "Venta creada correctamente",
          variant: "success",
        });

        if (orderId) {
          window.location.reload();
        } else {
          navigate("/sales");
        }
        });
      } catch (error) {
        handleSaveError(error);
      } finally {
        setSaving(false);
      }
    },
    [
      formData,
      products,
      payments,
      changeEntries,
      orderSituation,
      orderId,
      subtotal,
      discountAmount,
      productDiscountAmount,
      resolvedOrderDiscounts,
      total,
      isExistingClient,
      isAnonymousPurchase,
      isConsignment,
      savedPriceRules,
      priceRuleItems,
      couponCode,
      couponDiscountId,
      toast,
      navigate,
    ],
  );

  // ── Guardado desde el envío con courier ─────────────────────────────────
  // El courier (cotizar con precio del courier, generar guía) lee la venta de la
  // BD, así que antes se guarda lo que haya en pantalla, sin recargar la página.
  // Se corre en el render siguiente al pedido: así toma el estado ya actualizado
  // (p. ej. el costo de envío que se acaba de poner con "usar precio del courier"),
  // con el total recalculado, y no el de la closure de quien lo pidió.
  const saveInPlace = async (): Promise<number | null> => {
    if (orderId && !isDirty) return parseInt(orderId);
    if (!validateSale()) return null;
    setSaving(true);
    try {
      const id = await measure("venta_guardar", () => persistSale());
      if (!id) return null;
      if (orderId) {
        // Vuelve a leer la venta: ids de pagos y comprobantes subidos, productos
        // originales (para no repetir devoluciones) y el snapshot de isDirty.
        await loadOrderData(id, { silent: true });
        toast({ title: "Venta guardada", variant: "success" });
      } else {
        toast({ title: "Venta creada correctamente", variant: "success" });
        navigate(`/sales/edit/${id}`, { replace: true });
      }
      return id;
    } catch (error) {
      handleSaveError(error);
      return null;
    } finally {
      setSaving(false);
    }
  };
  const saveInPlaceRef = useRef(saveInPlace);
  saveInPlaceRef.current = saveInPlace;
  const pendingSaves = useRef<Array<(id: number | null) => void>>([]);
  const [saveTick, setSaveTick] = useState(0);
  useEffect(() => {
    if (saveTick === 0 || pendingSaves.current.length === 0) return;
    const waiting = pendingSaves.current;
    pendingSaves.current = [];
    saveInPlaceRef.current().then((id) => waiting.forEach((resolve) => resolve(id)));
  }, [saveTick]);

  /** Guarda la venta sin recargar; resuelve con su id o null si no se pudo. */
  const requestSaveInPlace = useCallback(
    () =>
      new Promise<number | null>((resolve) => {
        pendingSaves.current.push(resolve);
        setSaveTick((t) => t + 1);
      }),
    [],
  );

  // ── Cancelación de pedido ────────────────────────────────────────────────
  // Se abre el modal con el monto realmente cobrado: si es 0 no se pregunta
  // por devolución, porque sin pago completado nunca hubo ingreso de dinero.
  const openCancelModal = useCallback(async () => {
    if (!orderId) return;
    try {
      const paid = await fetchOrderPaidAmount(Number(orderId));
      setCancelPaidAmount(paid);
      setCancelModalOpen(true);
    } catch (error: any) {
      console.error("Error obteniendo pagos de la orden:", error);
      toastError(error, "No se pudo verificar los pagos del pedido");
    }
  }, [orderId, toast]);

  const confirmCancelOrder = useCallback(
    async (refund: OrderRefund | null) => {
      if (!orderId) return;
      setCancelling(true);
      try {
        // Cancelar es un cambio de situación más: mismo endpoint, con refund.
        const cancelSituation = (salesData?.situations || []).find(
          (s: any) => s.code === "CAN-HDN",
        );
        if (!cancelSituation) {
          throw new Error("No se encontró la situación Cancelado");
        }

        const result = await updateOrderSituation(
          Number(orderId),
          Number(cancelSituation.id),
          refund,
        );

        setCancelModalOpen(false);
        toast({
          title: "Pedido cancelado",
          description: result?.refunded_amount
            ? `Se registró la devolución de ${result.refunded_amount}`
            : "El stock reservado fue liberado",
          variant: "success",
        });
        navigate("/sales");
      } catch (error: any) {
        console.error("Error cancelando el pedido:", error);
        toastError(error, "Error al cancelar el pedido", "No se pudo cancelar");
      } finally {
        setCancelling(false);
      }
    },
    [orderId, salesData?.situations, toast, navigate],
  );

  // Elegir "Cancelado" en el combo no es un cambio de estado más: hay que
  // confirmar y, si la orden tenía cobro, capturar por dónde sale la
  // devolución. Se abre el modal en vez de dejar el estado seleccionado.
  const handleSituationChange = useCallback(
    (value: string) => {
      const situation = (salesData?.situations || []).find(
        (s: any) => s.id.toString() === value,
      );
      if (orderId && situation?.code === "CAN-HDN") {
        openCancelModal();
        return;
      }
      setOrderSituation(value);
    },
    [orderId, salesData?.situations, openCancelModal],
  );

  return {
    // State
    loading,
    saving,
    searchingClient,
    formData,
    products,
    cartGifts,
    payments,
    currentPayment,
    orderSituation,
    salesData,
    clientFound,
    selectedVariation,
    selectedStockTypeId,

    // Notes state (chat-style)
    notes,
    newNoteText,
    noteImagePreview,

    // Price list modal
    showPriceListModal,
    priceLists,
    priceListsLoading,

    // User warehouse / branch
    userWarehouseId,
    userWarehouseName,
    userWarehouseCode,
    userBranchAddress,
    loadingWarehouse,

    // Computed
    allShippingCosts,
    availableShippingCosts,
    filteredStates,
    filteredCities,
    filteredNeighborhoods,
    subtotal,
    discountAmount,
    productDiscountAmount,
    total,
    orderId,
    isPersonaJuridica,
    isPhySituation: !orderId ? false : isPhySituation,
    isComSituation: !orderId ? false : isComSituation,
    isVirSituation: !orderId ? false : isVirSituation,
    filteredSituations,

    // Cancelación de pedido
    handleSituationChange,
    canCancelOrder,
    cancelModalOpen,
    setCancelModalOpen,
    cancelPaidAmount,
    cancelling,
    openCancelModal,
    confirmCancelOrder,
    stockShortage,
    setStockShortage,
    availableSaleTypes,
    filteredPaymentMethods,
    allPaymentMethods: salesData?.paymentMethods ?? [],
    isAnonymousPurchase,
    isConsignment,
    sendingToFranchisee,
    sendedToFranchiseAt,
    sendedToFranchiseBy,
    clientHasTenantReference,
    clientTenantReference,
    clientWithoutNeura,
    // Computed: true when the saved order situation's status code (last_row) is "COM"
    isCompleted: currentStatusCode === "COM",
    needsBusinessAccountSelect,
    needsChangeBusinessAccountSelect,
    businessAccounts,

    // Change entries
    changeEntries,
    currentChangeEntry,

    // Actions
    setOrderSituation,
    setSelectedVariation,
    handleStockTypeChange,
    handleInputChange,
    handlePaymentChange,
    addPayment,
    removePayment,
    updatePaymentInList,
    handleSearchClient,
    handleSelectPriceList,
    handleAnonymousToggle,
    handleConsignmentToggle,
    handleSendToFranchisee,
    addProduct,
    handleBarcodeScan,
    removeProduct,
    updateProduct,
    handleSubmit,
    requestSaveInPlace,
    navigate,

    // Change entry actions
    handleChangeEntryChange,
    handleChangeVoucherSelect,
    removeChangeVoucher,
    addChangeEntry,
    removeChangeEntry,

    // Notes actions
    setNewNoteText,
    addNote,
    removeNote,
    handleNoteImageSelect,
    removeNoteImage,

    // Voucher actions
    handleVoucherSelect,
    removeVoucher,
    handleExistingPaymentVoucherSelect,
    removeExistingPaymentVoucher,
    historyModalOpen,
    createdOrderId,
    orderSituationTable,
    setHistoryModalOpen,

    // Order discounts (con el monto de los % ya calculado sobre el subtotal actual)
    orderDiscounts: resolvedOrderDiscounts,
    addOrderDiscount,
    removeOrderDiscount,
    confirmPayment,

    // Returns
    orderReturns,
    canReturnOrder,
    reloadSale,
    orderRefunded,

    // Customer points / level
    customerPoints,
    savedPriceRules,

    // Applied price rules
    appliedRules,
    shippingRule,
    ruleApplications,
    includedRuleSavings,
    variationRuleSavings,
    shippingCostBeforeRule,

    // Coupon (T-340)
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

    // Is dirty
    isDirty,

    // Products unlock (VIR situation)
    productsUnlocked,
    setProductsUnlocked,

    // Products table pagination (client-side)
    paginatedTableProducts,
    productsTablePagination,
    handleProductsTablePageChange,
    handleProductsTableSizeChange,
    productsTableSearchQuery,
    handleProductsTableSearchChange,

    // Signals
    lastSavedAt,
  };
};
