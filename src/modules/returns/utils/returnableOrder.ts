import type { BadgeProps } from "@/components/ui/badge";
import type { ReturnableOrder } from "../types/Returns.types";

type BadgeInfo = { label: string; variant: NonNullable<BadgeProps["variant"]> };
export type ReturnOption = { code: "DVT" | "DVP" | "CAM"; blocked: string | null };

/** De dónde sale el producto que trae el cliente: la venta o un cambio anterior. */
export type ExchangeOrigin = "order" | number;

const joinIds = (order: ReturnableOrder) => {
  const ids = order.exchanges.map((e) => `#${e.return_id}`);
  if (ids.length === 0) return "un cambio";
  return ids.length === 1 ? `el cambio ${ids[0]}` : `los cambios ${ids.join(", ")}`;
};

/** Estado del pedido y de sus devoluciones, en el orden en que se leen. */
export const getOrderBadges = (order: ReturnableOrder): BadgeInfo[] => {
  const badges: BadgeInfo[] = [];
  if (order.situation_name) {
    const variant =
      order.status_code === "CAN" ? "destructive-soft" : order.status_code === "COM" ? "success" : "warning";
    badges.push({ label: order.situation_name, variant });
  }
  // «Reembolsado» ya dice que la devolución fue total.
  if (order.has_total && order.status_code !== "CAN") badges.push({ label: "Devolución total", variant: "destructive-soft" });
  if (order.has_partial) badges.push({ label: "Devolución parcial", variant: "info" });
  if (order.has_exchange) badges.push({ label: "Con cambio", variant: "info" });
  if (order.has_open_return) badges.push({ label: "Devolución pendiente", variant: "warning" });
  return badges;
};

/** Qué se puede hacer con el pedido y, si algo no se puede, por qué. */
export const getReturnOptions = (order: ReturnableOrder): ReturnOption[] => {
  const nothingLeft = order.pending_units > 0 ? null : "No quedan productos de la venta por devolver.";
  return [
    {
      code: "DVT",
      blocked:
        nothingLeft ??
        (order.leaves_exchanged ? `El cliente tiene productos recibidos en ${joinIds(order)}.` : null) ??
        (order.is_delivered ? null : "El pedido sigue en proceso. Usa la devolución parcial."),
    },
    { code: "DVP", blocked: nothingLeft },
    {
      code: "CAM",
      blocked: order.pending_units > 0 || order.exchanges.length > 0 ? null : "No quedan productos por cambiar.",
    },
  ];
};

/** Un pedido cancelado o ya devuelto por completo se ve, pero no se elige. */
export const isSelectable = (order: ReturnableOrder) =>
  order.status_code !== "CAN" && !order.has_total && getReturnOptions(order).some((o) => !o.blocked);

export const getPendingLabel = (order: ReturnableOrder) => {
  if (!isSelectable(order)) return "Nada";
  if (order.pending_units === 0) return "Solo cambio";
  return `${order.pending_units} de ${order.sold_units}`;
};

export const getExchangeOrigins = (order: ReturnableOrder): ExchangeOrigin[] => [
  ...(order.pending_units > 0 ? (["order"] as const) : []),
  ...order.exchanges.map((e) => e.return_id),
];
