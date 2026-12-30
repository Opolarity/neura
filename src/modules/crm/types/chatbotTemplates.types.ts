// Plantillas de texto del chatbot (T-902). Viven en public.chatbot_templates y
// el bot las lee de ahí. T-917: cada una lleva una etiqueta principal (uno de
// los 11 temas de Jev) y etiquetas extra; un admin puede crear plantillas
// nuevas. Las especiales (locked) no cambian sus etiquetas.

/** Los 11 temas con que Jev clasifica cada turno del bot (neura-chatbot, src/core/jev.ts). */
export type ChatbotTemplateTopic =
  | "vender"
  | "recibir_pago"
  | "consultar_pedidos"
  | "puntos_y_datos"
  | "falla_web"
  | "conversacion"
  | "reclamo"
  | "pedir_asesor"
  | "propuesta_comercial"
  | "info_tienda"
  | "otro";


/** T-1278: quien creó la plantilla (sale de la auditoría). */
export interface ChatbotTemplateUserApi {
  id: string;
  name: string | null;
}

export interface ChatbotTemplateUser {
  id: string;
  name: string;
}

export interface ChatbotTemplateApi {
  id: number;
  name: string;
  content: string;
  status: string | null;
  description: string | null;
  topic: ChatbotTemplateTopic | null;
  origin: "system" | "erp";
  locked: boolean;
  /** T-922: para qué la usa el bot (el código la pide por rol). null = libre. */
  rol: string | null;
  /** T-922: si Jev puede mandarla sin pasar por el modelo. */
  sale_sola: boolean;
  /** T-921: en observación = el bot no la manda; Jev anota en sombra cuándo la habría elegido. */
  en_observacion?: boolean;
  created_at?: string;
  /** T-1278: quién la creó desde el ERP; null = vino con el bot. */
  created_by?: ChatbotTemplateUserApi | null;
  /** Etiquetas extra (nombres); la principal es `topic`. */
  tags: string[];
  placeholders: string[];
  required_placeholders: string[];
  updated_at: string;
  updated_by_name: string | null;
}

export interface ChatbotTemplatesListResponse {
  success: boolean;
  error?: string;
  data: ChatbotTemplateApi[];
}

export interface ChatbotTemplateUpdateResponse {
  success: boolean;
  error?: string;
  changed?: boolean;
  updated_at?: string;
}

export interface ChatbotTagApi {
  id: number;
  code: string;
  name: string;
  /** Uno de los 11 temas de Jev: puede ser la etiqueta principal. */
  is_jev: boolean;
  templates_count: number;
}

export interface ChatbotTagsListResponse {
  success: boolean;
  error?: string;
  data: ChatbotTagApi[];
}

export interface ChatbotTemplateCreateResponse {
  success: boolean;
  error?: string;
  id?: number;
  name?: string;
}

/** T-922: se elimina cualquiera que no esté bloqueada. */
export interface ChatbotTemplateDeleteResponse {
  success: boolean;
  error?: string;
  id?: number;
  name?: string;
  rol?: string | null;
}

export interface ChatbotTemplate {
  id: number;
  name: string;
  content: string;
  description: string | null;
  /** Etiqueta principal: uno de los 11 temas de Jev. */
  topic: ChatbotTemplateTopic | null;
  /** Etiquetas extra (nombres). */
  tags: string[];
  /** true si la creó un admin desde el ERP. */
  fromErp: boolean;
  /** Bloqueada: la arma el bot en un flujo fijo (pedido, pago, comprobantes); solo se edita el texto. */
  locked: boolean;
  /** T-922: el paso del flujo que cumple (solo las bloqueadas tienen rol; el bot la pide por él). */
  rol: string | null;
  /** T-922: Jev puede mandarla sin pasar por el modelo. */
  saleSola: boolean;
  createdAt: string | null;
  /** T-1278: quién la creó; null = vino con el bot. */
  createdBy: ChatbotTemplateUser | null;
  /** Datos que el bot sabe rellenar en esta plantilla. */
  placeholders: string[];
  /** Datos que el texto no puede perder. */
  requiredPlaceholders: string[];
  updatedAt: string;
  updatedByName: string | null;
  /** true si alguien la editó desde el ERP. Crearla no cuenta como edición. */
  edited: boolean;
}

/** Las etiquetas de una plantilla: la principal y las extra (nombres). */
export interface ChatbotTemplateMeta {
  topic: ChatbotTemplateTopic;
  tags: string[];
}

export interface ChatbotTemplateCreateInput extends ChatbotTemplateMeta {
  name: string;
  content: string;
}

/** T-921: qué elige Jev para un mensaje de ejemplo (servicio del bot, /outbound/template-test). */
export interface TemplateTestChoice {
  ganadora: string | null;
  probabilidad: number | null;
  accion: "jev_manda" | "llm_candidatas" | "sin_cambio";
  motivo: string | null;
  tema: string | null;
  error: string | null;
}

export interface TemplateTestResult {
  /** Modo de Jev del bot: en "shadow" u "off" Jev no manda nada solo hoy. */
  modoTenant: string;
  resultados: Array<{ ejemplo: string; hoy: TemplateTestChoice; conBorrador: TemplateTestChoice }>;
  parecidas: Array<{ nombre: string; similitud: number }>;
}

export interface TemplateTestApi {
  modo_tenant: string;
  resultados: Array<{ ejemplo: string; hoy: TemplateTestChoice; con_borrador: TemplateTestChoice }>;
  parecidas: Array<{ nombre: string; similitud: number }>;
}

/** Valor de «Creado por» para las plantillas que vinieron con el bot (sin usuario). */
export const SYSTEM_CREATOR = "system";

/** Lo que se elige en el pop-up de filtros (la búsqueda y el orden van aparte). */
export interface ChatbotTemplateFilters {
  /**
   * T-917: el id de una etiqueta, "none" (sin etiqueta principal) o "" (todas).
   * Una plantilla entra si la etiqueta es su principal o una de sus extra.
   */
  tag: string;
  /** Ids de usuario o SYSTEM_CREATOR. Vacío = todos. */
  createdBy: string[];
}

export const EMPTY_TEMPLATE_FILTERS: ChatbotTemplateFilters = { tag: "", createdBy: [] };

export type ChatbotTemplateOrder = "name" | "created-desc" | "created-asc" | "edited-desc" | "edited-asc";
