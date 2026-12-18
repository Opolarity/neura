import { Filter } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ListFilter } from 'lucide-react'
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { SearchInput } from "@/shared/components/search-input";

interface AccountsFilterBarProps {
  search: string;
  onSearchChange: (text: string) => void;
  order?: string | null;
  handleOrderChange: (value: string) => void;
  onOpen: () => void;
  hasActiveFilters?: boolean;
}

export const AccountsFilterBar = ({
  search,
  onSearchChange,
  order,
  handleOrderChange,
  onOpen,
  hasActiveFilters,
}: AccountsFilterBarProps) => {
  return (
    <div className="flex items-center gap-2">
      {/* Buscador */}
      <SearchInput
        value={search}
        onSearch={onSearchChange}
        placeholder="Buscar por nombre o documento..."
      />

      <TooltipIconButton
        onClick={onOpen}
        variant={hasActiveFilters ? "default" : "outline"}
        icon={<ListFilter className="w-4 h-4" />}
        label="Filtrar"
      />

      <Select
        value={order || "none"}
        onValueChange={(value) =>
          handleOrderChange(value === "none" ? "none" : value)
        }
      >
        <SelectTrigger className="w-auto">
          <SelectValue placeholder="Ordenar por" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Sin orden</SelectItem>
          <SelectItem value="alp-asc">Nombre (A-Z)</SelectItem>
          <SelectItem value="alp-dsc">Nombre (Z-A)</SelectItem>
          <SelectItem value="date-asc">Fecha mas antigua</SelectItem>
          <SelectItem value="date-dec">Fecha mas reciente</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};
