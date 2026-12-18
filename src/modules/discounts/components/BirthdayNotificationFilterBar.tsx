import { SearchInput } from "@/shared/components/search-input";

interface BirthdayNotificationFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
}

/**
 * Buscador de la pantalla de cumpleanos. Filtra contra el servidor (nombre
 * y telefono), no sobre la pagina que se esta viendo: escribir aqui busca
 * en todos los cumpleanos de la ventana, no solo en los 20 visibles.
 * El debounce lo pone useBirthdayNotifications.
 */
export const BirthdayNotificationFilterBar = ({
  search,
  onSearchChange,
}: BirthdayNotificationFilterBarProps) => (
  <div className="flex items-center gap-2 p-4">
    <SearchInput
      value={search}
      onSearch={onSearchChange}
      placeholder="Buscar por nombre o teléfono..."
      className="w-full max-w-sm"
    />
  </div>
);
