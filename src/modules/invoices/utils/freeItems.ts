// Productos regalados de una venta (S-404).
//
// Una promo tipo "boxer gratis" deja la línea de la venta en S/ 0. SUNAT no acepta una
// línea sin valor: pide cuánto vale lo que se regala. Por eso el comprobante la lleva con
// su precio normal y un descuento por el mismo monto: el total no cambia y emit-invoice
// la declara como operación gratuita.

export type OrderProduct = {
  order_id?: number | string | null;
  product_variation_id?: number | string | null;
  product_price?: number | string | null;
  product_discount?: number | string | null;
};

export type ReferencePrices = Map<string, number>;

export const referenceKey = (
  orderId: number | string | null | undefined,
  variationId: number | string | null | undefined,
): string => `${orderId}:${variationId}`;

export const isUnpriced = (product: OrderProduct): boolean => !(Number(product.product_price) > 0);

/** Sin precio de referencia, la línea queda como estaba. */
export const applyReferencePrices = <T extends OrderProduct>(
  products: T[],
  prices: ReferencePrices,
  defaultOrderId?: number | string,
): T[] =>
  products.map((product) => {
    if (!isUnpriced(product)) return product;
    const price = prices.get(
      referenceKey(product.order_id ?? defaultOrderId, product.product_variation_id),
    );
    // product_discount es POR UNIDAD (T-630), igual que el precio.
    return price ? { ...product, product_price: price, product_discount: price } : product;
  });
