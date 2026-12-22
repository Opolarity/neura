/**
 * Productos regalados en el comprobante (S-404).
 *
 *   node --test src/modules/invoices/utils/freeItems.test.ts
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { applyReferencePrices, referenceKey } from "./freeItems.ts";
import { prorateGlobalDiscount } from "./orderDiscounts.ts";

describe("applyReferencePrices", () => {
  const prices = new Map([[referenceKey(1, 10), 30]]);

  it("a free product gets its price and an equal discount", () => {
    assert.deepEqual(
      applyReferencePrices([{ product_variation_id: 10, product_price: 0, product_discount: 0 }], prices, 1),
      [{ product_variation_id: 10, product_price: 30, product_discount: 30 }],
    );
  });

  it("sold products and free ones without a reference stay the same", () => {
    const products = [
      { product_variation_id: 10, product_price: 25, product_discount: 5 },
      { product_variation_id: 11, product_price: 0, product_discount: 0 },
      { order_id: 2, product_variation_id: 10, product_price: 0, product_discount: 0 },
    ];
    assert.deepEqual(applyReferencePrices(products, prices, 1), products);
  });
});

describe("prorateGlobalDiscount with a free line", () => {
  const line = (total: number, price: number) => ({ quantity: 1, price, discount: price - total, igv: 0, total });

  it("the free last line never takes the rounding", () => {
    const items = prorateGlobalDiscount([line(33.33, 33.33), line(33.33, 33.33), line(33.33, 33.33), line(0, 30)], (i) => i.price, -10);
    assert.equal(items[3].total, 0);
    assert.equal(items[3].discount, 30);
    assert.equal(+items.reduce((s, i) => s + i.total, 0).toFixed(2), 89.99);
  });
});
