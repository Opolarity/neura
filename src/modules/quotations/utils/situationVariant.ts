import type { BadgeProps } from "@/components/ui/badge";

type BadgeVariant = NonNullable<BadgeProps["variant"]>;

/** El color de cada situación, por código: ámbar por decidir, azul en curso, verde listo. */
const SITUATION_VARIANT: Record<string, BadgeVariant> = {
  "INQUO-HDN": "warning",
  "QUOT-HDN": "info",
  "SENDP-HDN": "info",
  "RECP-HDN": "info",
  "PROC-HDN": "info",
  "SENDSUP-VIR": "info",
  "REC-PHY": "success",
  "PAID-PHY": "success",
  "CAN-HDN": "destructive-soft",
};

export const situationVariant = (code: string | null | undefined): BadgeVariant =>
  SITUATION_VARIANT[code ?? ""] ?? "outline";
