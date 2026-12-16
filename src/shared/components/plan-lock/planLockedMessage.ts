import type { TenantSubscription } from "@/modules/auth/types";

/** Aviso de solo texto para lo que el plan del tenant no incluye. */
export function planLockedMessage(plan: TenantSubscription) {
  return `Disponible desde el plan ${plan.name}. Sube de plan para usarlo.`;
}
