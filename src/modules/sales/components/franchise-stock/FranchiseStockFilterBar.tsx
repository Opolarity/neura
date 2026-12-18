import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ListFilter } from "lucide-react";
import FranchiseeSelect from "./FranchiseeSelect";
import { FranchiseeTenant } from "../../types/FranchiseStock.types";
import { SearchInput } from "@/shared/components/search-input";

interface FranchiseStockFilterBarProps {
  franchisees: FranchiseeTenant[];
  loadingFranchisees: boolean;
  tenantReference: string | null;
  onSelectFranchisee: (value: string) => void;
  search: string;
  onSearchChange: (text: string) => void;
  onOpen: () => void;
  order?: string | null;
  onOrderChange: (value: string) => void;
  hasActiveFilters?: boolean;
}

export default function FranchiseStockFilterBar({
  franchisees,
  loadingFranchisees,
  tenantReference,
  onSelectFranchisee,
  search,
  order,
  onSearchChange,
  onOpen,
  onOrderChange,
  hasActiveFilters,
}: FranchiseStockFilterBarProps) {
  // Los demás controles no hacen nada hasta elegir franquiciado: sin él no hay
  // consulta que filtrar.
  const disabled = !tenantReference;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* El mismo selector del modal de entrada: una sola forma de listar
          franquiciados en toda la pantalla. */}
      <FranchiseeSelect
        franchisees={franchisees}
        value={tenantReference ?? ""}
        onValueChange={onSelectFranchisee}
        disabled={loadingFranchisees}
        placeholder={
          loadingFranchisees
            ? "Cargando franquiciados..."
            : "Selecciona un franquiciado"
        }
        triggerClassName="w-[240px]"
      />

      <SearchInput
        value={search}
        onSearch={onSearchChange}
        placeholder="Buscar productos..."
        disabled={disabled}
      />

      <TooltipIconButton
        onClick={onOpen}
        variant={hasActiveFilters ? "default" : "outline"}
        disabled={disabled}
        icon={<ListFilter className="w-4 h-4" />}
        label="Filtrar"
      />

      <Select
        value={order || "none"}
        onValueChange={(value) => onOrderChange(value)}
        disabled={disabled}
      >
        <SelectTrigger className="w-auto">
          <SelectValue placeholder="Ordenar por" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Sin orden</SelectItem>
          <SelectItem value="alp-asc">Nombre (A-Z)</SelectItem>
          <SelectItem value="alp-dsc">Nombre (Z-A)</SelectItem>
          <SelectItem value="stc-asc">Menor stock</SelectItem>
          <SelectItem value="stc-dsc">Mayor stock</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
