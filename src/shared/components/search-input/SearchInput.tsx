import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/shared/utils/utils";

interface SearchInputProps {
  /** Búsqueda aplicada. El campo se sincroniza con ella (p. ej. al limpiar filtros). */
  value: string;
  /** Se llama al pulsar la lupa o Enter, nunca en cada tecla. */
  onSearch: (value: string) => void;
  placeholder?: string;
  "aria-label"?: string;
  disabled?: boolean;
  /** Ancho del bloque (campo + lupa), p. ej. "w-[280px]" o "flex-1". */
  className?: string;
}

/**
 * Buscador estándar de la barra de un listado (neura-styles, parte 7): campo sin
 * icono dentro y botón de lupa al lado. Busca con la lupa o con Enter; escribir no
 * dispara consultas al servidor.
 */
export const SearchInput = ({
  value,
  onSearch,
  placeholder = "Buscar...",
  "aria-label": ariaLabel,
  disabled,
  className,
}: SearchInputProps) => {
  const [text, setText] = useState(value);

  useEffect(() => {
    setText(value);
  }, [value]);

  const submit = () => onSearch(text);

  return (
    <div className={cn("flex gap-2", className)}>
      <Input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
        type="text"
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        disabled={disabled}
        className="min-w-0 flex-1"
      />
      <Button type="button" variant="outline" onClick={submit} disabled={disabled} aria-label="Buscar">
        <Search className="w-4 h-4" />
      </Button>
    </div>
  );
};

export default SearchInput;
