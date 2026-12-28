import { ListFilter } from "lucide-react";
import { SearchInput } from "@/shared/components/search-input";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";

interface PriceRulesFilterBarProps {
  search: string;
  onSearchChange: (search: string) => void;
  onOpen: () => void;
  hasActiveFilters: boolean;
}

export const PriceRulesFilterBar = ({
  search,
  onSearchChange,
  onOpen,
  hasActiveFilters,
}: PriceRulesFilterBarProps) => {
  return (
    <div className="flex items-center gap-2">
      <SearchInput
        value={search}
        onSearch={onSearchChange}
        placeholder="Buscar por nombre o código..."
      />
      <TooltipIconButton
        onClick={onOpen}
        variant={hasActiveFilters ? "default" : "outline"}
        icon={<ListFilter className="w-4 h-4" />}
        label="Filtrar"
      />
    </div>
  );
};
