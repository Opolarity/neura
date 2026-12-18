import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ListFilter } from "lucide-react";
import { SearchInput } from "@/shared/components/search-input";

interface SalesFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  onOpen: () => void;
  order?: string | null;
  onOrderChange: (value: string) => void;
  hasActiveFilters?: boolean;
}

const SalesFilterBar = ({
  search,
  onSearchChange,
  onOpen,
  order,
  onOrderChange,
  hasActiveFilters,
}: SalesFilterBarProps) => {
  return (
    <div className="flex items-center gap-2">
      <SearchInput
        value={search}
        onSearch={onSearchChange}
        placeholder="Buscar por cliente o documento..."
      />
      {/*comentario para hacer pull*/}
      <TooltipIconButton
        variant={hasActiveFilters ? "default" : "outline"}
        onClick={onOpen}
        icon={<ListFilter className="w-4 h-4" />}
        label="Filtrar"
      />

      <Select
        value={order || "none"}
        onValueChange={(value) =>
          onOrderChange(value === "none" ? "none" : value)
        }
      >
        <SelectTrigger className="w-auto">
          <SelectValue placeholder="Ordenar por" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Sin orden</SelectItem>
          <SelectItem value="date_desc">Fecha (más reciente)</SelectItem>
          <SelectItem value="date_asc">Fecha (más antigua)</SelectItem>
          <SelectItem value="total_desc">Total (mayor)</SelectItem>
          <SelectItem value="total_asc">Total (menor)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};

export default SalesFilterBar;
