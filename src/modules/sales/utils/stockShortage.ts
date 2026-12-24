import { FunctionError } from "@/shared/utils/functionError";

/** Prenda de la venta a la que no le alcanza el stock de su almacén. */
export interface StockShortageItem {
  variationId: number;
  sku: string | null;
  productName: string;
  terms: string | null;
  warehouse: string;
  required: number;
  available: number;
  missing: number;
}

export interface StockShortage {
  situationName: string;
  items: StockShortageItem[];
}

interface StockShortageBody {
  situation_name?: string;
  missing_stock?: Array<{
    variation_id: number;
    sku: string | null;
    product_name: string;
    terms: string | null;
    warehouse: string;
    required: number;
    available: number;
    missing: number;
  }>;
}

/**
 * Saca del error las prendas sin stock que devuelve sp_update_order_situation
 * al pasar una venta a una situación de entrega física. `null` si el error es
 * otro.
 */
export const stockShortageFromError = (error: unknown): StockShortage | null => {
  if (!(error instanceof FunctionError) || error.code !== "INSUFFICIENT_STOCK") {
    return null;
  }

  const body = error.body as StockShortageBody | undefined;
  if (!body?.missing_stock?.length) return null;

  return {
    situationName: body.situation_name ?? "",
    items: body.missing_stock.map((item) => ({
      variationId: item.variation_id,
      sku: item.sku,
      productName: item.product_name,
      terms: item.terms,
      warehouse: item.warehouse,
      required: item.required,
      available: item.available,
      missing: item.missing,
    })),
  };
};
