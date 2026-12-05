// Pestañas de listados que viven dentro de la vista Negocio (antes eran
// opciones propias del menú). Cada una conserva su permiso de siempre.
export const BUSINESS_LIST_TABS = [
  { id: "almacenes", label: "Almacenes", code: "warehouses.list" },
  { id: "sucursales", label: "Sucursales", code: "branches.list" },
] as const;

export type BusinessListTabId = (typeof BUSINESS_LIST_TABS)[number]["id"];

/** Plantillas de impresión: van al final de la pestaña Documentos de Negocio. */
export const PRINT_TEMPLATES_CODE = "print_templates.list";
export const DOCUMENTS_TAB_ID = "documents";

/** Tipos de inventario: van debajo de los campos de la pestaña Operación. */
export const STOCK_TYPES_CODE = "stock_types.list";
export const OPERATIONS_TAB_ID = "operations";

/** Codes que también abren Negocio desde el menú: basta con uno. */
export const BUSINESS_EXTRA_CODES = [
  ...BUSINESS_LIST_TABS.map((tab) => tab.code),
  PRINT_TEMPLATES_CODE,
  STOCK_TYPES_CODE,
];

/** id del <form> de Negocio: el botón Guardar vive fuera de él. */
export const BUSINESS_FORM_ID = "business-form";

export const businessTabPath = (
  businessPath: string,
  tab: BusinessListTabId | typeof DOCUMENTS_TAB_ID | typeof OPERATIONS_TAB_ID,
) =>
  `${businessPath}?tab=${tab}`;
