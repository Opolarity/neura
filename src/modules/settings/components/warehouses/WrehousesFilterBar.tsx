import { ListFilter } from "lucide-react";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { SearchInput } from "@/shared/components/search-input";

interface WarehousesFilterBarProps {
    search: string;
    onSearchChange: (text: string) => void;
    onOpen: () => void;
    hasActiveFilters?: boolean;
}

const WarehousesFilterBar = ({
    search,
    onSearchChange,
    onOpen,
    hasActiveFilters
}: WarehousesFilterBarProps) => {
    return (
        <div className="flex items-center gap-2">
            <SearchInput
              value={search}
              onSearch={onSearchChange}
              placeholder="Buscar almacenes..."
            />

            <TooltipIconButton onClick={onOpen} variant={hasActiveFilters ? "default" : "outline"} icon={<ListFilter className="w-4 h-4" />} label="Filtrar" />
        </div>
    )
}

export default WarehousesFilterBar