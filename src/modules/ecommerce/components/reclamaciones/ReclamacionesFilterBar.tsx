import { useEffect, useState } from "react";
import { ListFilter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ComponentPermission } from "@/shared/components/component-permission";
import { SelectionExport, type RowSelection } from "@/shared/components/selection-guard";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { COMPLAINTS_EXPORT_CODES } from "../../utils/complaintsExport";

interface ReclamacionesFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  onOpenFilters: () => void;
  hasActiveFilters: boolean;
  selection: RowSelection;
  onExport: () => void;
  exporting: boolean;
  exportDisabled: boolean;
}

/** Barra de Reclamaciones: buscador (lupa o Enter), «Filtrar» y, a la derecha, «Exportar». */
const ReclamacionesFilterBar = ({
  search,
  onSearchChange,
  onOpenFilters,
  hasActiveFilters,
  selection,
  onExport,
  exporting,
  exportDisabled,
}: ReclamacionesFilterBarProps) => {
  const [inputValue, setInputValue] = useState(search);

  useEffect(() => {
    setInputValue(search);
  }, [search]);

  const handleSearch = () => onSearchChange(inputValue.trim());

  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-2">
        {/* Busca por número de reclamo o correo, que es lo que el SP sabe resolver. */}
        <Input
          placeholder="Buscar por N° de reclamo o correo..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          className="w-80"
        />
        <Button variant="outline" onClick={handleSearch} aria-label="Buscar">
          <Search className="w-4 h-4" />
        </Button>
      </div>

      <TooltipIconButton
        variant={hasActiveFilters ? "default" : "outline"}
        onClick={onOpenFilters}
        icon={<ListFilter className="w-4 h-4" />}
        label="Filtrar"
      />

      <ComponentPermission codeIn={COMPLAINTS_EXPORT_CODES}>
        <SelectionExport
          selection={selection}
          onExport={onExport}
          exporting={exporting}
          disabled={exportDisabled}
        />
      </ComponentPermission>
    </div>
  );
};

export default ReclamacionesFilterBar;
