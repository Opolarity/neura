import type { ReactNode } from "react";
import { Download, Loader2 } from "lucide-react";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { SelectionSummary } from "./SelectionSummary";
import type { RowSelection } from "./useRowSelection";

interface SelectionExportProps {
  selection: RowSelection;
  onExport: () => void;
  exporting?: boolean;
  disabled?: boolean;
  /** Otras acciones sobre lo marcado: van entre el resumen y «Exportar». */
  children?: ReactNode;
}

/**
 * Lo que va en la esquina derecha de la barra de un listado: el resumen de la
 * selección y «Exportar», que saca lo marcado o, sin nada marcado, todo lo
 * filtrado (neura-styles, parte 7).
 */
export const SelectionExport = ({
  selection,
  onExport,
  exporting = false,
  disabled = false,
  children,
}: SelectionExportProps) => {
  const { count } = selection;
  const label = count > 0 ? `Exportar ${count} seleccionado${count === 1 ? "" : "s"}` : "Exportar todo";

  return (
    <div className="ml-auto flex items-center gap-2">
      <SelectionSummary
        count={count}
        total={selection.total}
        onSelectAll={selection.selectAll}
        onClear={selection.clear}
        selectingAll={selection.selectingAll}
      />
      {children}
      <TooltipIconButton
        variant="outline"
        onClick={onExport}
        disabled={exporting || disabled || selection.selectingAll}
        icon={exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
        label={exporting ? "Generando..." : label}
      />
    </div>
  );
};
