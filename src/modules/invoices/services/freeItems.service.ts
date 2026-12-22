import { supabase } from "@/integrations/supabase/client";
import {
  applyReferencePrices,
  isUnpriced,
  referenceKey,
  type OrderProduct,
  type ReferencePrices,
} from "../utils/freeItems";

// Las tablas que se leen aquí, sin los tipos generados (order_price_rule_items no está).
type Rows<R> = PromiseLike<{ data: R[] | null; error: unknown }>;
type RuleRow = { order_id: number; variation_id: number; unit_price: number };
type ListPriceRow = {
  product_variation_id: number;
  price: number;
  sale_price: number | null;
  price_list: { code: string } | null;
};

type OrderRef = { id: number; price_list_code?: string | null };

/**
 * Pone a los productos regalados (precio 0) su precio normal y un descuento igual.
 * El precio sale de la regla que los regaló; si la venta no la guardó, de la lista de
 * precios de la venta. Si no hay ninguno, la línea sigue en 0 y emit-invoice lo avisa.
 */
export const withFreeItemReference = async <T extends OrderProduct>(
  orders: OrderRef[],
  products: T[],
): Promise<T[]> => {
  const free = products.filter(isUnpriced);
  if (free.length === 0 || orders.length === 0) return products;

  const defaultOrderId = orders[0].id;
  const variationIds = [...new Set(free.map((p) => p.product_variation_id).filter(Boolean))];
  if (variationIds.length === 0) return products;

  const [rules, listPrices] = await Promise.all([
    supabase
      .from("order_price_rule_items" as never)
      .select("order_id, variation_id, unit_price")
      .in("order_id", orders.map((o) => o.id))
      .in("variation_id", variationIds)
      .gt("discounted_qty", 0)
      .gt("unit_price", 0) as unknown as Rows<RuleRow>,
    supabase
      .from("product_price")
      .select("product_variation_id, price, sale_price, price_list:price_list_id(code)")
      .in("product_variation_id", variationIds.map(Number)) as unknown as Rows<ListPriceRow>,
  ]);
  if (rules.error) console.error("order_price_rule_items:", rules.error);
  if (listPrices.error) console.error("product_price:", listPrices.error);

  const prices: ReferencePrices = new Map();
  for (const order of orders) {
    for (const row of listPrices.data || []) {
      if (row.price_list?.code !== order.price_list_code) continue;
      const price = Number(row.sale_price) || Number(row.price) || 0;
      if (price > 0) prices.set(referenceKey(order.id, row.product_variation_id), price);
    }
  }
  // La regla manda sobre la lista: es el precio que tenía el día de la venta.
  for (const row of rules.data || []) {
    prices.set(referenceKey(row.order_id, row.variation_id), Number(row.unit_price));
  }

  return applyReferencePrices(products, prices, defaultOrderId);
};
