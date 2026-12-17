import { MasterPlanLine, MasterPlanLinesResponse } from "../types/planning.types";

/** Una línea del plan: OP × O/C × estilo × color. */
export const masterPlanLineKey = (line: MasterPlanLine) =>
  `${line.productionOrderId}-${line.cutOrderId ?? "x"}-${line.productId}-${line.color}`;

/**
 * El plan recortado a unas líneas, para exportar solo lo marcado: los totales
 * del pie se suman de esas líneas (los del backend son de todo el filtro).
 */
export const withMasterPlanLines = (
  plan: MasterPlanLinesResponse,
  lines: MasterPlanLine[]
): MasterPlanLinesResponse => {
  const sizes = new Map<string, MasterPlanLinesResponse["totals"]["sizes"][number]>();
  let quantity = 0;
  for (const line of lines) {
    quantity += line.quantity;
    for (const size of line.sizes) {
      const key = size.size?.trim().toUpperCase() || "Otros";
      const total = sizes.get(key);
      sizes.set(key, total ? { ...total, quantity: total.quantity + size.quantity } : { ...size });
    }
  }
  return { ...plan, data: lines, totals: { quantity, sizes: [...sizes.values()] } };
};
