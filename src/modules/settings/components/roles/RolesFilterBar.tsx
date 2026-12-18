import { useEffect, useState } from "react";
import { ListFilter, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";

interface RolesFilterBarProps {
    search: string;
    onSearchChange: (text: string) => void;
    onOpen: () => void;
    hasActiveFilters?: boolean;
}

const RolesFilterBar = ({
    search,
    onSearchChange,
    onOpen,
    hasActiveFilters
}: RolesFilterBarProps) => {
    const [inputValue, setInputValue] = useState(search);

    useEffect(() => {
        setInputValue(search);
    }, [search]);

    const handleSearch = () => {
        onSearchChange(inputValue);
    };

    return (
        <div className="flex items-center gap-2">
            <div className="flex gap-2">
                <Input
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    type="text"
                    placeholder="Buscar roles..."
                />
                <Button variant="outline" onClick={handleSearch} aria-label="Buscar">
                    <Search className="w-4 h-4" />
                </Button>
            </div>

            <TooltipIconButton onClick={onOpen} variant={hasActiveFilters ? "default" : "outline"} icon={<ListFilter className="w-4 h-4" />} label="Filtrar" />
        </div>
    )
}

export default RolesFilterBar
