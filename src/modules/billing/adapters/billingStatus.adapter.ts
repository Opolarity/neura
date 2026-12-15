import type { BillingStatus, BillingStatusApiResponse } from "../types/Billing.types";

export const NO_BILLING_ALERT: BillingStatus = {
  overdue: false,
  message: "",
  whatsappPhone: null,
  whatsappUrl: null,
};

/** Por si el admin dejó el texto vacío en Tasks: la franja igual debe decir algo. */
const FALLBACK_MESSAGE =
  "Tienes un pago pendiente con Neura. Regulariza tu pago para evitar el corte del servicio.";

const toText = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

/** Solo deja pasar `wa.me` / `api.whatsapp.com` por https: el enlace sale de otro sistema. */
const toWhatsAppUrl = (value: unknown): string | null => {
  const raw = toText(value);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const hostOk = url.hostname === "wa.me" || url.hostname.endsWith("whatsapp.com");
    return url.protocol === "https:" && hostOk ? url.toString() : null;
  } catch {
    return null;
  }
};

export const billingStatusAdapter = (
  response: BillingStatusApiResponse | null | undefined,
): BillingStatus => {
  const data = response?.data;
  if (data?.overdue !== true) return NO_BILLING_ALERT;

  return {
    overdue: true,
    message: toText(data.message) || FALLBACK_MESSAGE,
    whatsappPhone: toText(data.whatsapp_phone).replace(/^\+/, "") || null,
    whatsappUrl: toWhatsAppUrl(data.whatsapp_url),
  };
};
