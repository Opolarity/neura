import { ReactNode, useState, useEffect } from "react";
import { Search, ListFilter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";

interface CatalogFilterBarProps {
  search: string;
  onSearchChange: (text: string) => void;
  onOpen: () => void;
  hasActiveFilters?: boolean;
  placeholder?: string;
  /** Lo que va en la esquina derecha de la barra (Exportar). */
  actions?: ReactNode;
}

export const CatalogFilterBar = ({
  search,
  onSearchChange,
  onOpen,
  hasActiveFilters,
  placeholder = "Buscar por nombre o código...",
  actions,
}: CatalogFilterBarProps) => {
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
          placeholder={placeholder}
          className="px-4 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
        />
        <Button variant="outline" onClick={handleSearch}>
          <Search className="w-4 h-4" />
        </Button>
      </div>

      <TooltipIconButton
        onClick={onOpen}
        variant={hasActiveFilters ? "default" : "outline"}
        icon={<ListFilter className="w-4 h-4" />}
        label="Filtrar"
      />

      {actions}
    </div>
  );
};
