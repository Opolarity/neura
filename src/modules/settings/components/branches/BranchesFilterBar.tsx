import { ListFilter } from "lucide-react";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { SearchInput } from "@/shared/components/search-input";

interface BranchesFilterBarProps {
    search: string;
    onSearchChange: (text: string) => void;
    onOpen?: () => void;
    hasActiveFilters?: boolean;
}

const BranchesFilterBar = ({
    search,
    onSearchChange,
    onOpen,
    hasActiveFilters
}: BranchesFilterBarProps) => {
    return (
        <div className="flex items-center gap-2">
            <SearchInput
              value={search}
              onSearch={onSearchChange}
              placeholder="Buscar sucursales..."
            />
            {onOpen && (
                <TooltipIconButton onClick={onOpen} variant={hasActiveFilters ? "default" : "outline"} icon={<ListFilter className="w-4 h-4" />} label="Filtrar" />
            )}
        </div>
    )
}

export default BranchesFilterBar
