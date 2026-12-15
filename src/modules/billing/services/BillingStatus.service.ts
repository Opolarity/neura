import { invokeFunction } from "@/integrations/supabase/invokeFunction";
import type { BillingStatusApiResponse } from "../types/Billing.types";

/**
 * Estado de cobro de la empresa en OPOLARITY Tasks (franja de pago pendiente).
 * La edge function ya responde `{ data: { overdue: false } }` ante cualquier
 * fallo de Tasks; los errores que lleguen hasta aquí (sesión, red) los absorbe
 * el adapter vía el hook.
 */
export const getBillingStatus = async (): Promise<BillingStatusApiResponse> =>
  invokeFunction<BillingStatusApiResponse>("get-billing-status", {
    method: "POST",
    body: {},
  });
