/** Respuesta cruda de la edge function `get-billing-status` (`data` de Tasks). */
export interface BillingStatusApiData {
  overdue?: boolean;
  oldest_due_date?: string | null;
  days_overdue?: number | null;
  pending_count?: number | null;
  pending_amount?: number | null;
  currency?: string | null;
  message?: string | null;
  whatsapp_phone?: string | null;
  whatsapp_message?: string | null;
  whatsapp_url?: string | null;
}

export interface BillingStatusApiResponse {
  data?: BillingStatusApiData | null;
}

/** Lo que necesita la franja. `overdue: false` = no se pinta nada. */
export interface BillingStatus {
  overdue: boolean;
  message: string;
  whatsappPhone: string | null;
  whatsappUrl: string | null;
}
