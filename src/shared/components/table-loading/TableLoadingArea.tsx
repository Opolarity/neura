import { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/shared/utils/utils";

interface TableLoadingAreaProps {
  loading: boolean;
  /** Filas que hay ahora en la tabla: el velo solo sale si hay algo que cubrir. */
  rowCount: number;
  className?: string;
  children: ReactNode;
}

/**
 * Envuelve un `<Table>` y, al recargar, pone un velo con el spinner sobre las
 * filas. La cabecera se sigue leyendo: es `sticky z-10` y va después del velo en
 * el DOM, así que queda por encima. Por eso el velo no lleva más de `z-10`.
 */
export const TableLoadingArea = ({ loading, rowCount, className, children }: TableLoadingAreaProps) => (
  <div className={cn("relative", className)} aria-busy={loading}>
    {loading && rowCount > 0 && (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )}
    {children}
  </div>
);
