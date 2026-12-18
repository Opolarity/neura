import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PriceRuleFilters } from "../../types/priceRule.types";
import { SearchInput } from "@/shared/components/search-input";

interface PriceRulesFilterBarProps {
  filters: PriceRuleFilters;
  onSearchChange: (search: string) => void;
  onFilterChange: (key: keyof PriceRuleFilters, value: string | null) => void;
}

export const PriceRulesFilterBar = ({
  filters,
  onSearchChange,
  onFilterChange,
}: PriceRulesFilterBarProps) => {
  return (
    <div className="flex flex-wrap gap-3">
      <SearchInput
        value={filters.search}
        onSearch={onSearchChange}
        placeholder="Buscar por nombre o código..."
        className="flex-1 min-w-[200px]"
      />
      <Select
        value={filters.rule_type || "all"}
        onValueChange={(val) =>
          onFilterChange("rule_type", val === "all" ? null : val)
        }
      >
        <SelectTrigger className="w-[160px]">
          <SelectValue placeholder="Tipo" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos los tipos</SelectItem>
          <SelectItem value="automatic">Automática</SelectItem>
          <SelectItem value="coupon">Cupón</SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={filters.is_active || "all"}
        onValueChange={(val) =>
          onFilterChange("is_active", val === "all" ? null : val)
        }
      >
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos</SelectItem>
          <SelectItem value="true">Activas</SelectItem>
          <SelectItem value="false">Inactivas</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};
