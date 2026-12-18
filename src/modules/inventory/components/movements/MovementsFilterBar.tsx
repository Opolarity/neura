import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ListFilter } from "lucide-react";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { SearchInput } from "@/shared/components/search-input";

interface MovementsFilterBarProps {
    search: string;
    onSearchChange: (text: string) => void;
    onOpen: () => void;
    order: string;
    onOrderChange: (order: string) => void;
    hasActiveFilters?: boolean;
}

const MovementsFilterBar = ({
    search,
    onSearchChange,
    onOpen,
    order,
    onOrderChange,
    hasActiveFilters
}: MovementsFilterBarProps) => {
    return (
        <div className="flex items-center gap-2">
            <SearchInput
              value={search}
              onSearch={onSearchChange}
              placeholder="Buscar movimientos..."
            />

            <TooltipIconButton onClick={onOpen} variant={hasActiveFilters ? "default" : "outline"} icon={<ListFilter className="w-4 h-4" />} label="Filtrar" />

            <Select
                value={order || "desc"}
                onValueChange={(value) =>
                    onOrderChange(value)
                }
            >
                <SelectTrigger className="w-auto">
                    <SelectValue placeholder="Ordenar por" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="desc">Más reciente</SelectItem>
                    <SelectItem value="alp-asc">Nombre (A-Z)</SelectItem>
                    <SelectItem value="alp-dsc">Nombre (Z-A)</SelectItem>
                    <SelectItem value="cant-dsc">Cantidad más alta</SelectItem>
                    <SelectItem value="cant-asc">Cantidad más baja</SelectItem>
                    <SelectItem value="date-dsc">Fecha más reciente</SelectItem>
                    <SelectItem value="date-asc">Fecha más antigua</SelectItem>
                </SelectContent>
            </Select>
        </div>
    )
}

export default MovementsFilterBar