// Pestañas de la vista Comercial (Configuración). Antes cada una era una
// opción propia del menú; conservan su ruta (que redirige aquí) y su permiso.
export const COMMERCIAL_PATH = "/settings/commercial";

export const COMMERCIAL_TABS = [
  { id: "precios", label: "Precios", code: "price_lists.list", oldPath: "/settings/price-list" },
  { id: "envios", label: "Envíos", code: "shipments.list", oldPath: "/shipping" },
  { id: "metodos-pago", label: "Métodos de pago", code: "payment_methods.list", oldPath: "/settings/payment-methods" },
  { id: "cuentas", label: "Cuentas de negocio", code: "business_accounts.list", oldPath: "/settings/business-accounts" },
  { id: "canales", label: "Canales de venta", code: "sales_channels.list", oldPath: "/settings/order-channel-types" },
] as const;

export type CommercialTabId = (typeof COMMERCIAL_TABS)[number]["id"];

/** Codes que abren Comercial desde el menú: basta con uno. */
export const COMMERCIAL_CODES = COMMERCIAL_TABS.map((tab) => tab.code);

export const commercialTabPath = (tab: CommercialTabId) => `${COMMERCIAL_PATH}?tab=${tab}`;
