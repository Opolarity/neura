import { ListFilter } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { SearchInput } from "@/shared/components/search-input";

interface UsersFilterBarProps {
  search: string;
  handleSearchChange: (text: string) => void;
  onFilterClick: () => void;
  order: string | undefined;
  onOrderChange: (value: string) => void;
  hasActiveFilters?: boolean;
}

const UsersFilterBar = ({
  search,
  handleSearchChange,
  onFilterClick,
  order,
  onOrderChange,
  hasActiveFilters,
}: UsersFilterBarProps) => {
  return (
    <div className="flex items-center gap-2">
      <SearchInput
        value={search}
        onSearch={handleSearchChange}
        placeholder="Buscar usuarios..."
      />

      <TooltipIconButton variant={hasActiveFilters ? "default" : "outline"} onClick={onFilterClick} icon={<ListFilter className="w-4 h-4" />} label="Filtrar" />

      <Select value={order || "none"} onValueChange={onOrderChange}>
        <SelectTrigger className="w-auto">
          <SelectValue placeholder="Ordenar por" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Sin orden</SelectItem>
          <SelectItem value="alp-asc">Nombre (A-Z)</SelectItem>
          <SelectItem value="alp-dsc">Nombre (Z-A)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};

export default UsersFilterBar;
