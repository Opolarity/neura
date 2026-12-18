import { ListFilter } from "lucide-react";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { SearchInput } from "@/shared/components/search-input";

interface SupportRequestsFilterBarProps {
  /** Término tal cual lo escribe el usuario (sin debounce). */
  search: string;
  hasActiveFilters: boolean;
  onSearchChange: (value: string) => void;
  /** Abre el modal donde viven tipo / creada por / estado / origen. */
  onOpen: () => void;
}

/**
 * Un buscador de texto libre y el botón que abre el modal de filtros, igual que
 * el resto de listados del ERP (ver ProductsFilterBar / SalesFilterBar).
 *
 * La búsqueda se resuelve en el servidor, no sobre la página ya cargada: con
 * paginación de servidor, filtrar en el cliente solo encontraría lo que está a
 * la vista. Cruza título, código de solicitud (`S-n`) y código de la tarea
 * vinculada (`T-n`), y el prefijo lo compara ya concatenado la API, así que
 * "S-21", "s-21" y "21" encuentran lo mismo.
 */
export const SupportRequestsFilterBar = ({
  search,
  hasActiveFilters,
  onSearchChange,
  onOpen,
}: SupportRequestsFilterBarProps) => {
  return (
    <div className="flex items-center gap-2">
      {/* El buscador NO se deshabilita mientras carga: cada término dispara una
          consulta, y bloquear el campo en vuelo le robaría el foco al usuario a
          media palabra. */}
      <SearchInput
        value={search}
        onSearch={onSearchChange}
        placeholder="Buscar por nombre, S-21 o T-45..."
        aria-label="Buscar por nombre, código de solicitud o código de tarea"
        className="w-[280px]"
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
