import type { BadgeProps } from "@/components/ui/badge";
import { QuotationServiceApi } from "../types/Quotations.types";

/** Por debajo de medio céntimo no se debe nada. */
const CENT_TOLERANCE = 0.005;

/**
 * Cómo va el pago de una línea, calculado con lo que se debe y lo pagado. Es
 * null mientras no se deba nada: se debe desde que está en proceso o recibida.
 */
export const linePaymentStatus = (
  service: Pick<QuotationServiceApi, "payable" | "paid" | "pending">,
): { label: string; variant: BadgeProps["variant"] } | null => {
  if (Number(service.payable ?? 0) <= 0) return null;
  if (Number(service.pending ?? 0) <= CENT_TOLERANCE) return { label: "Pagado", variant: "success" };
  if (Number(service.paid ?? 0) > 0) return { label: "Parcial", variant: "warning" };
  return { label: "Pendiente", variant: "warning" };
};
