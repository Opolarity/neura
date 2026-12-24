import type { BadgeProps } from "@/components/ui/badge";
import type { ReturnableOrder } from "../types/Returns.types";

type BadgeInfo = { label: string; variant: NonNullable<BadgeProps["variant"]> };
export type ReturnTypeCode = "DVT" | "DVP" | "CAM";
/** Título de cada tipo cuando ya se sabe qué se va a registrar. */
export const NEW_RETURN_TITLES: Record<ReturnTypeCode, string> = {
  DVT: "Nueva devolución total",
  DVP: "Nueva devolución parcial",
  CAM: "Nuevo cambio",
};

export type ReturnChoice = {
  key: string;
  code: ReturnTypeCode;
  /** Cambio del que sale el producto; null si es de la venta. */
  fromReturnId: number | null;
  title: string;
  detail: string;
  blocked: string | null;
};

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
export const getReturnChoices = (order: ReturnableOrder): ReturnChoice[] => {
  const nothingLeft = order.pending_units > 0 ? null : "No quedan productos de la venta por devolver.";
  return [
    {
      key: "DVT",
      code: "DVT",
      fromReturnId: null,
      title: "Devolución total",
      detail: "Devuelve todo lo que queda de la venta.",
      blocked:
        nothingLeft ??
        (order.leaves_exchanged ? `El cliente tiene productos recibidos en ${joinIds(order)}.` : null) ??
        (order.is_delivered ? null : "El pedido sigue en proceso. Usa la devolución parcial."),
    },
    {
      key: "DVP",
      code: "DVP",
      fromReturnId: null,
      title: "Devolución parcial",
      detail: "Devuelve solo algunos productos.",
      blocked: nothingLeft,
    },
    {
      key: "CAM",
      code: "CAM",
      fromReturnId: null,
      title: "Cambio",
      detail: "Trae un producto de la venta y se lleva otro.",
      blocked: nothingLeft,
    },
    ...order.exchanges.map((e): ReturnChoice => ({
      key: `CAM-${e.return_id}`,
      code: "CAM",
      fromReturnId: e.return_id,
      title: `Cambiar lo recibido en el cambio #${e.return_id}`,
      detail: e.products,
      blocked: null,
    })),
  ];
};

/** Las mismas opciones, dichas desde la venta: devolverla completa es cancelarla. */
export const getSaleReturnChoices = (order: ReturnableOrder): ReturnChoice[] =>
  getReturnChoices(order).map((choice) =>
    choice.code === "DVT"
      ? {
          ...choice,
          title: "Cancelar toda la venta",
          detail: "Devuelve todo lo que queda y el pedido pasa a Reembolsado.",
        }
      : choice,
  );

/** Un pedido cancelado o ya devuelto por completo se ve, pero no se elige. */
export const isSelectable = (order: ReturnableOrder) =>
  order.status_code !== "CAN" && !order.has_total && getReturnChoices(order).some((c) => !c.blocked);

/** Lo que se ofrece al tocar un pedido: con el tipo ya elegido, solo lo de ese tipo que se puede. */
export const getOrderChoices = (order: ReturnableOrder, typeCode: ReturnTypeCode | null) =>
  typeCode
    ? getReturnChoices(order).filter((c) => c.code === typeCode && !c.blocked)
    : getReturnChoices(order);

/** Por qué ese tipo no se puede en un pedido que sí admite otros. */
export const getTypeBlockedReason = (order: ReturnableOrder, typeCode: ReturnTypeCode | null) =>
  typeCode && isSelectable(order) && getOrderChoices(order, typeCode).length === 0
    ? getReturnChoices(order).find((c) => c.code === typeCode)?.blocked ?? null
    : null;

export const getPendingLabel = (order: ReturnableOrder) => {
  if (!isSelectable(order)) return "Nada";
  if (order.pending_units === 0) return "Solo cambio";
  return `${order.pending_units} de ${order.sold_units}`;
};
