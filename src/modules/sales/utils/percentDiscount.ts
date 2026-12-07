// Descuentos manuales en porcentaje (S-379).
//
// La venta sigue guardando los descuentos en S/: el descuento por unidad en
// order_products.product_discount y los ajustes de la venta en
// order_discounts.discount_amount (con signo). El porcentaje solo vive mientras se arma
// la venta y se convierte a S/ cada vez que cambia su base, así el backend, el
// comprobante y los reportes no cambian.
//  - Por producto: % del precio unitario vigente (ya con las reglas de precio).
//  - De la venta: % del subtotal neto (ya con los descuentos por producto).

import type { OrderDiscount } from "../types";

export type DiscountUnit = "amount" | "percent";

const round2 = (n: number) => Math.round(n * 100) / 100;

export const clampPercent = (percent: number) => Math.min(Math.max(percent, 0), 100);

/** Descuento por unidad en S/ para un % del precio unitario. */
export const unitDiscountFromPercent = (price: number, percent: number) =>
  round2((price * clampPercent(percent)) / 100);

/** «10 %», «12.5 %». Solo para la pantalla: el nombre guardado no lleva el %. */
export const formatPercent = (percent: number) => `${Number(Math.abs(percent).toFixed(2))} %`;

/**
 * Recalcula el descuento por unidad de una línea con descuento en %, con su precio
 * actual. Devuelve la misma línea si no cambia nada.
 */
export function withPercentDiscount<
  T extends { price: number; discountAmount: number; discountPercent?: number | null },
>(item: T): T {
  if (item.discountPercent == null) return item;
  const discountAmount = unitDiscountFromPercent(item.price, item.discountPercent);
  return discountAmount === item.discountAmount ? item : { ...item, discountAmount };
}

/**
 * Monto en S/ de los ajustes de la venta en %, sobre el subtotal neto. El % trae signo,
 * igual que el monto: negativo descuenta y positivo recarga.
 */
export const resolveOrderDiscounts = (discounts: OrderDiscount[], subtotal: number): OrderDiscount[] =>
  discounts.map((d) =>
    d.percent == null ? d : { ...d, amount: round2((subtotal * d.percent) / 100) },
  );
