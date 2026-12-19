import { forwardSituations, SituationOption } from "../services/Quotations.service";
import { QuotationServiceApi } from "../types/Quotations.types";

/**
 * Situaciones que no se eligen a mano en una cotización. «En proceso» es avance
 * del taller y se marca en la orden de producción. «Pagado» la pone la base sola
 * al saldar lo recibido: elegirla a mano restaba del stock lo que había entrado.
 */
const NEVER_OFFERED = ["PROC-HDN", "PAID-PHY"];
/** Se le manda el trabajo a un taller; una compra de material no lo necesita. */
const SENT_TO_SUPPLIER = "SENDP-HDN";

type SituationLine = Pick<QuotationServiceApi, "material_id" | "last_situation">;

/** A qué situaciones puede pasar una línea. La suya sale siempre, aunque sea antigua. */
export const situationOptionsFor = (
  situations: SituationOption[],
  line: SituationLine,
): SituationOption[] => {
  const currentId = line.last_situation?.situation_id ?? null;
  const hidden = [...NEVER_OFFERED];
  if (line.material_id !== null) hidden.push(SENT_TO_SUPPLIER);

  return forwardSituations(situations, currentId).filter(
    (s) => s.id === currentId || !hidden.includes(s.code ?? ""),
  );
};

/**
 * A qué situaciones pueden pasar TODAS las líneas marcadas: ninguna retrocede.
 * Se quita la que ya tienen todas, que no cambiaría nada.
 */
export const bulkSituationOptions = (
  situations: SituationOption[],
  lines: SituationLine[],
): SituationOption[] => {
  const perLine = lines.map(
    (line) => new Set(situationOptionsFor(situations, line).map((s) => s.id)),
  );
  return situations.filter(
    (s) =>
      perLine.every((ids) => ids.has(s.id)) &&
      lines.some((line) => line.last_situation?.situation_id !== s.id),
  );
};
