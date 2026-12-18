import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ListFilter } from "lucide-react";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { SearchInput } from "@/shared/components/search-input";

interface CategoriesFilterBarProps {
    search: string;
    onSearchChange: (text: string) => void;
    onOpen: () => void;
    order?: string | null;
    onOrderChange: (value: string) => void;
    hasActiveFilters?: boolean;
}

export default function CategoriesFilterBar({
    search,
    order,
    onSearchChange,
    onOpen,
    onOrderChange,
    hasActiveFilters,
}: CategoriesFilterBarProps) {
    return (
        <div className="flex items-center gap-2">
            <SearchInput
              value={search}
              onSearch={onSearchChange}
              placeholder="Buscar categorías..."
            />

            <TooltipIconButton onClick={onOpen} variant={hasActiveFilters ? "default" : "outline"} icon={<ListFilter className="w-4 h-4" />} label="Filtrar" />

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
                    <SelectItem value="prd-asc">Menos productos</SelectItem>
                    <SelectItem value="prd-dsc">Más productos</SelectItem>
                </SelectContent>
            </Select>
        </div>
    );
}
