import type { BadgeProps } from "@/components/ui/badge";

// Color del estado de un cambio o devolución. El código puede llevar prefijo (REC-PHY).
export const situationVariant = (code?: string | null): NonNullable<BadgeProps["variant"]> => {
  if (code?.includes("PHY")) return "success"; // Aceptado
  if (code?.includes("VIR")) return "warning"; // Pendiente
  if (code?.includes("HDN")) return "destructive-soft"; // Anulado
  return "pending";
};
