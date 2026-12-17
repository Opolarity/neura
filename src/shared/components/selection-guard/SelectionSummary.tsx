import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectedCount } from "./SelectedCount";

interface SelectionSummaryProps {
  count: number;
  /** Filas que cumplen los filtros vigentes, en todas las páginas. */
  total: number;
  onSelectAll: () => void;
  onClear: () => void;
  /** Mientras se piden las filas de las otras páginas. */
  selectingAll?: boolean;
}

/**
 * Contador de la selección con «Seleccionar los N» y «Quitar selección».
 *
 * La casilla de la cabecera solo marca la página visible; «Seleccionar los N»
 * marca todo lo filtrado sin ir página por página. No pinta nada con 0 marcadas.
 */
export const SelectionSummary = ({
  count,
  total,
  onSelectAll,
  onClear,
  selectingAll = false,
}: SelectionSummaryProps) =>
  count > 0 ? (
    <div className="flex items-center gap-1">
      <SelectedCount count={count} />
      {count < total && (
        <Button variant="link" size="sm" className="px-2" onClick={onSelectAll} disabled={selectingAll}>
          {selectingAll && <Loader2 className="w-4 h-4 animate-spin" />}
          Seleccionar los {total}
        </Button>
      )}
      <Button variant="link" size="sm" className="px-2" onClick={onClear} disabled={selectingAll}>
        Quitar selección
      </Button>
    </div>
  ) : null;
