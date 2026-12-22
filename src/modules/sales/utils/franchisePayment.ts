import type { FranchiseProductRow } from "../services/FranchiseProducts.service";

/** Unidades que aún no se pagan: lo enviado (neto) menos lo ya vendido. */
export const unpaidUnits = (row: FranchiseProductRow): number =>
  Math.max(row.quantity - (row.soldByFranchise ?? 0), 0);
