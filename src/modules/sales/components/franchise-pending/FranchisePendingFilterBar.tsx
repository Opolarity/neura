import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  FranchiseeMultiSelect,
  type FranchiseeMultiSelectOption,
} from "../FranchiseeMultiSelect";
import { SearchInput } from "@/shared/components/search-input";

interface FranchisePendingFilterBarProps {
  onlyPending: boolean;
  onOnlyPendingChange: (value: boolean) => void;
  franchiseeOptions: FranchiseeMultiSelectOption[];
  accountIds: number[];
  onAccountIdsChange: (value: number[]) => void;
  search: string;
  onSearchChange: (value: string) => void;
}

export default function FranchisePendingFilterBar({
  onlyPending,
  onOnlyPendingChange,
  franchiseeOptions,
  accountIds,
  onAccountIdsChange,
  search,
  onSearchChange,
}: FranchisePendingFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* Filtro principal de la pantalla (T-782). */}
      <div className="flex items-center gap-2">
        <Checkbox
          id="only-pending"
          checked={onlyPending}
          onCheckedChange={(checked) => onOnlyPendingChange(checked === true)}
        />
        <Label htmlFor="only-pending" className="cursor-pointer">
          Solo pendientes de aceptar
        </Label>
      </div>

      <div className="w-[280px]">
        <FranchiseeMultiSelect
          options={franchiseeOptions}
          value={accountIds}
          onChange={onAccountIdsChange}
        />
      </div>

      <SearchInput
        value={search}
        onSearch={onSearchChange}
        placeholder="Buscar pedido o franquiciado..."
        className="w-[240px]"
      />
    </div>
  );
}
