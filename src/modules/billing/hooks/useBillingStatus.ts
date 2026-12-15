import { useQuery } from "@tanstack/react-query";
import { getBillingStatus } from "../services/BillingStatus.service";
import { billingStatusAdapter, NO_BILLING_ALERT } from "../adapters/billingStatus.adapter";
import type { BillingStatus } from "../types/Billing.types";

const REFRESH_MS = 10 * 60 * 1000;

/**
 * Consulta el estado de cobro al montar y cada 10 minutos. Nunca lanza ni
 * muestra toasts: si algo falla, la franja simplemente no aparece.
 */
export const useBillingStatus = (): BillingStatus => {
  const { data } = useQuery({
    queryKey: ["billing-status"],
    queryFn: async () => {
      try {
        return billingStatusAdapter(await getBillingStatus());
      } catch (error) {
        console.warn("[billing-status] no se pudo consultar:", error);
        return NO_BILLING_ALERT;
      }
    },
    staleTime: REFRESH_MS,
    refetchInterval: REFRESH_MS,
    refetchIntervalInBackground: true,
    retry: false,
  });

  return data ?? NO_BILLING_ALERT;
};
