import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ListFilter, X } from "lucide-react";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { SearchInput } from "@/shared/components/search-input";

interface MovementsFilterBarProps {
  search: string;
  onSearchChange: (text: string) => void;
  onOpenFilterModal: () => void;
  order?: string | null;
  onOrderChange: (value: string) => void;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
}

export default function MovementsFilterBar({
  search,
  onSearchChange,
  onOpenFilterModal,
  order,
  onOrderChange,
  hasActiveFilters = false,
  onClearFilters,
}: MovementsFilterBarProps) {
  return (
    <div className="flex items-center gap-2">
      <SearchInput
        value={search}
        onSearch={onSearchChange}
        placeholder="Buscar movimientos..."
      />

      <TooltipIconButton onClick={onOpenFilterModal} variant={hasActiveFilters ? "default" : "outline"} icon={<ListFilter className="w-4 h-4" />} label="Filtros" />

      <Select
        value={order || "none"}
        onValueChange={(value) => onOrderChange(value)}
      >
        <SelectTrigger className="w-auto min-w-[150px]">
          <SelectValue placeholder="Ordenar por" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Sin orden</SelectItem>
          <SelectItem value="date-dsc">Fecha (mas reciente)</SelectItem>
          <SelectItem value="date-asc">Fecha (mas antigua)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
