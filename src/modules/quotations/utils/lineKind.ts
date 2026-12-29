import { QuotationServiceApi, ServiceTab } from "../types/Quotations.types";

/**
 * Compra o servicio, por la propia línea: con material es una compra. Una
 * cotización puede llevar las dos, así que su código (OC-/OS-) no lo dice.
 */
export const lineKindOf = (service: Pick<QuotationServiceApi, "material_id">): ServiceTab =>
  service.material_id !== null ? "MATERIAL" : "SERVICE";
