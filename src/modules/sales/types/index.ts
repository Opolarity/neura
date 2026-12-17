// =============================================
// Sales Module Types
// =============================================

import type { PriceRuleItem } from "../rules/applyPriceRules";

// Form Data Types
export interface SaleFormData {
  documentType: string;
  documentNumber: string;
  customerName: string;
  customerLastname: string;
  customerLastname2: string;
  email: string;
  phone: string;
  phoneWhatsapp: string;
  saleType: string;
  priceListId: string;
  saleDate: string;
  vendorName: string;
  shippingMethod: string;
  shippingMethodId: string;
  shippingCost: string;
  countryId: string;
  stateId: string;
  cityId: string;
  neighborhoodId: string;
  address: string;
  addressReference: string;
  receptionPerson: string;
  receptionPhone: string;
  withShipping: boolean;
  employeeSale: boolean;
  notes: string;
}

export interface SaleProduct {
  variationId: number;
  productId?: number;
  productName: string;
  variationName: string;
  sku: string;
  quantity: number;
  receivedByFranchise?: number | null;
  price: number;
  originalPrice: number; // precio original antes de reglas
  discountAmount: number; // descuento en monto (S/)
  discountPercent?: number | null; // S-379: si viene, discountAmount es este % del precio
  stockTypeId: number; // tipo de inventario del que se descontará
  stockTypeName: string; // nombre del tipo de inventario
  maxStock: number; // stock disponible para este producto/almacén/tipo
  imageUrl?: string | null;
  isGift?: boolean;
  fromOrder?: boolean; // true si fue cargado desde order_products (edición)
  manualPrice?: boolean; // precio escrito a mano: el motor de reglas no lo recalcula
}

export interface SalePayment {
  id: string; // unique identifier for the payment entry
  dbId?: number; // real DB id from order_payment table (set when loaded from server)
  paymentMethodId: string;
  amount: string;
  confirmationCode: string;
  // Hasta 3 comprobantes por pago/vuelto (T-116)
  voucherUrls?: string[];
  voucherFiles?: File[];
  voucherPreviews?: string[];
  businessAccountId?: string; // manual selection when payment method has business_account_id = 0
  completed?: boolean;
  updated_by?: string | null;
}

// API Response Types
export interface DocumentType {
  id: number;
  name: string;
  code: string | null;
  personType: number; // 1 = persona natural, 2 = persona jurídica
}

// Document Lookup Response (external API)
export interface DocumentLookupResponse {
  found: boolean;
  nombres?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;
  razonSocial?: string;
  error?: string;
}

export interface SaleType {
  id: number;
  name: string;
}

export interface PriceList {
  id: number;
  code: string | null;
  name: string;
}

export interface PaymentMethod {
  id: number;
  name: string;
  businessAccountId: number | null;
  code?: string | null;
}

export interface BusinessAccountOption {
  id: number;
  name: string;
  bank: string;
}

export interface Situation {
  id: number;
  name: string;
  code: string | null;
  order: number | null;
}

export interface StockType {
  id: number;
  name: string;
  code: string | null;
  is_active: boolean;
}

export interface Country {
  id: number;
  name: string;
}

export interface State {
  id: number;
  name: string;
  countryId: number;
}

export interface City {
  id: number;
  name: string;
  stateId: number;
}

export interface Neighborhood {
  id: number;
  name: string;
  cityId: number;
}

export interface ShippingMethod {
  id: number;
  name: string;
}

export interface ShippingCost {
  id: number;
  name: string;
  cost: number;
  shippingMethodId: number;
  countryId: number | null;
  stateId: number | null;
  cityId: number | null;
  neighborhoodId: number | null;
}

export interface ProductVariation {
  id: number;
  sku: string;
  productId: number;
  productTitle: string;
  imageUrl: string | null;
  stock: number;
  terms: Array<{
    id: number;
    name: string;
  }>;
  prices: Array<{
    priceListId: number;
    price: number;
    salePrice: number | null;
  }>;
}

export interface ProductForSearch {
  id: number;
  title: string;
  variations: ProductVariation[];
}

// Sales Form Data Response
export interface SalesFormDataResponse {
  documentTypes: DocumentType[];
  saleTypes: SaleType[];
  priceLists: PriceList[];
  shippingMethods: ShippingMethod[];
  countries: Country[];
  states: State[];
  cities: City[];
  neighborhoods: Neighborhood[];
  products: ProductForSearch[];
  paymentMethods: PaymentMethod[];
  paymentMethodSaleTypes: { paymentMethodId: number; saleTypeId: number }[];
  situations: Situation[];
  stockTypes: StockType[];
}

// Create Order Request
export interface CreateOrderRequest {
  documentType: string;
  documentNumber: string;
  customerName: string;
  customerLastname: string;
  customerLastname2: string | null;
  email: string | null;
  phone: string | null;
  phoneWhatsapp: string | null;
  saleType: string;
  priceListId: string | null;
  shippingMethod: string | null;
  shippingMethodId: number | null;
  shippingCost: number | null;
  countryId: string | null;
  stateId: string | null;
  cityId: string | null;
  neighborhoodId: string | null;
  address: string | null;
  addressReference: string | null;
  receptionPerson: string | null;
  receptionPhone: string | null;
  withShipping: boolean;
  employeeSale: boolean;
  notes: string | null;
  subtotal: number;
  discount: number;
  total: number;
  change: number;
  isExistingClient: boolean; // true if client exists in accounts table
  products: Array<{
    variationId: number;
    quantity: number;
    price: number;
    discountAmount: number;
    stockTypeId: number;
  }>;
  payments: Array<{
    dbId?: number | null; // id real de order_payment: permite a update-order emparejar por id en vez de adivinar
    paymentMethodId: number;
    amount: number;
    date: string;
    confirmationCode: string | null;
    voucherUrls: string[] | null;
    businessAccountId?: number | null;
    completed?: boolean;
    updated_by?: string | null;
  }>;
  changeEntries: Array<{
    paymentMethodId: number;
    amount: number;
    voucherUrls?: string[] | null;
    businessAccountId?: number | null;
  }>;
  initialSituationId: number;
  isConsignment?: boolean;
  /** T-340: id en `discounts` del cupón canjeado; create-order registra su uso. */
  couponDiscountId?: number | null;
  /** T-1158: `ruleItems` del motor con el ahorro del envío completado (reporte de reglas). */
  priceRuleItems?: PriceRuleItem[];
  discounts?: Array<{
    name: string;
    discount_amount: number;
    code: string;
  }>;
}

// Order Discount (for order_discounts table)
export interface OrderDiscount {
  id?: string;
  name: string;
  amount: number;
  code: string;
  /** S-379: ajuste en % del subtotal, con signo; si viene, amount se recalcula con él. */
  percent?: number;
}

// Client Search Result
export interface ClientSearchResult {
  id: number;
  name: string;
  lastName: string;
  lastName2: string | null;
  email: string | null;
  phone: string | null;
}

// Datos guardados en la ficha del cliente, listos para rellenar una venta
export interface ClientContactData {
  phone: string;
  phoneWhatsapp: string;
  countryId: string;
  stateId: string;
  cityId: string;
  neighborhoodId: string;
  address: string;
  addressReference: string;
}

// Local Note for chat-style notes (before saving)
export interface LocalNote {
  id: string;
  message: string;
  imageFile?: File;
  imagePreview?: string;
  createdAt: Date;
  userName: string;
}

// Server-side paginated product variation (from SP)
export interface PaginatedProductVariation {
  productId: number;
  productTitle: string;
  variationId: number;
  sku: string;
  imageUrl: string | null;
  stock: number;
  terms: Array<{ id: number; name: string }>;
  prices: Array<{
    price_list_id: number;
    price: number;
    sale_price: number | null;
  }>;
}

// Paginated response metadata
export interface PaginationMeta {
  page: number;
  size: number;
  total: number;
}

export type ModuleTypeApiResponse = {
  types: {
    id: number;
  }[];
};

export interface OrdersSituationsByIdApiResponse {
  created_at: string;
  situations: {
    name: string;
  };
  statuses: {
    name: string;
  };
  profiles?: {
    account_id: number;
    accounts: {
      name: string;
      last_name: string | null;
    };
  } | null;
}

export interface OrdersSituationsById {
  situation_name: string;
  statuses_name: string;
  created_at: string;
  created_by_name: string;
}
