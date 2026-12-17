import { useEffect, useState } from "react";
import { Download, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectionSummary } from "@/shared/components/selection-guard";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import InvoicesFilterModal from "./InvoicesFilterModal";
import type { ActiveInvoiceFilters } from "@/modules/invoices/hooks/useInvoices";
import type { InvoiceType } from "@/modules/invoices/types/Invoices.types";

interface InvoicesFilterBarProps {
  activeFilters?: ActiveInvoiceFilters;
  onApply?: (filters: ActiveInvoiceFilters) => void;
  onClear?: () => void;
  hasActiveFilters?: boolean;
  invoiceTypes?: InvoiceType[];
  search: string;
  onSearchChange: (value: string) => void;
  /** Comprobantes marcados: con alguno, Exportar saca solo esos. */
  selectedCount: number;
  /** Comprobantes que cumplen los filtros, en todas las páginas. */
  totalCount: number;
  onSelectAllFiltered: () => void;
  onClearSelection: () => void;
  selectingAll: boolean;
  onExport: () => void;
  exportLoading: boolean;
  exportDisabled: boolean;
}

const InvoicesFilterBar = ({
  activeFilters,
  onApply,
  onClear,
  hasActiveFilters,
  invoiceTypes,
  search,
  onSearchChange,
  selectedCount,
  totalCount,
  onSelectAllFiltered,
  onClearSelection,
  selectingAll,
  onExport,
  exportLoading,
  exportDisabled,
}: InvoicesFilterBarProps) => {
  const [inputValue, setInputValue] = useState(search);

  useEffect(() => {
    setInputValue(search);
  }, [search]);

  const handleSearch = () => onSearchChange(inputValue);

  const exportLabel =
    selectedCount > 0
      ? `Exportar ${selectedCount} seleccionado${selectedCount === 1 ? "" : "s"}`
      : "Exportar todo";

  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-2">
        <Input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          placeholder="Buscar por serie, cliente, documento u orden..."
          className="w-80"
        />
        <Button variant="outline" onClick={handleSearch} aria-label="Buscar">
          <Search className="w-4 h-4" />
        </Button>
      </div>

      <InvoicesFilterModal
        activeFilters={activeFilters}
        onApply={onApply}
        onClear={onClear}
        invoiceTypes={invoiceTypes}
        hasActiveFilters={hasActiveFilters}
      />

      {/* Exportar: siempre en la esquina derecha de la barra */}
      <div className="ml-auto flex items-center gap-2">
        <SelectionSummary
          count={selectedCount}
          total={totalCount}
          onSelectAll={onSelectAllFiltered}
          onClear={onClearSelection}
          selectingAll={selectingAll}
        />
        <TooltipIconButton
          variant="outline"
          onClick={onExport}
          disabled={exportLoading || exportDisabled || selectingAll}
          icon={
            exportLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )
          }
          label={exportLoading ? "Generando..." : exportLabel}
        />
      </div>
    </div>
  );
};

export default InvoicesFilterBar;
