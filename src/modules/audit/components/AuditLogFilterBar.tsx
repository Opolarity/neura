import { Button } from "@/components/ui/button";
import { ListFilter, X } from "lucide-react";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { SearchInput } from "@/shared/components/search-input";

interface AuditLogFilterBarProps {
  search: string;
  onSearchChange: (text: string) => void;
  onOpenFilterModal: () => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

const AuditLogFilterBar = ({
  search,
  onSearchChange,
  onOpenFilterModal,
  hasActiveFilters,
  onClearFilters,
}: AuditLogFilterBarProps) => (
  <div className="flex flex-wrap items-center gap-2">
    <SearchInput
      value={search}
      onSearch={onSearchChange}
      placeholder="Buscar por ID, usuario, referencia o campo..."
      className="w-full sm:w-80"
    />

    <TooltipIconButton
      onClick={onOpenFilterModal}
      variant={hasActiveFilters ? "default" : "outline"}
      icon={<ListFilter className="w-4 h-4" />}
      label="Filtros"
    />

    {hasActiveFilters && (
      <Button variant="ghost" onClick={onClearFilters} className="gap-2">
        <X className="w-4 h-4" />
        Limpiar
      </Button>
    )}
  </div>
);

export default AuditLogFilterBar;
