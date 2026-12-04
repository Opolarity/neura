// Pestañas de la pantalla Clasificaciones (categorías, etiquetas, marcas y
// atributos). Cada una conserva el permiso que tenía como opción propia del
// menú: la pestaña solo se muestra si el usuario lo tiene.
export const CLASSIFICATION_TABS = [
  { key: "categorias", label: "Categorías", code: "product_categories.list" },
  { key: "etiquetas", label: "Etiquetas", code: "product_tags.list" },
  { key: "marcas", label: "Marcas", code: "product_brands.list" },
  { key: "atributos", label: "Atributos", code: "product_attributes.list" },
] as const;

export type ClassificationTab = (typeof CLASSIFICATION_TABS)[number]["key"];

export const CLASSIFICATIONS_PATH = "/products/classifications";

/** Codes que abren la opción del menú: basta con uno. */
export const CLASSIFICATION_CODES = CLASSIFICATION_TABS.map((tab) => tab.code);

export const classificationPath = (tab: ClassificationTab) =>
  `${CLASSIFICATIONS_PATH}?tab=${tab}`;
