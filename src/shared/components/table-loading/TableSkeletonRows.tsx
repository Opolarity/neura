import { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/shared/utils/utils";

// `bg-muted`, el color del Skeleton base, es casi blanco y no se distingue ni de
// la fila ni de la franja plomo de las pares.
const TONE = "bg-muted-foreground/15";

interface TableSkeletonRowsProps {
  /** Cuántas filas: el tamaño de página elegido. */
  rows: number;
  /** Las celdas de una fila (`SkeletonCell`), en el orden de la cabecera. */
  children: ReactNode;
}

/**
 * Filas de la primera carga de una tabla, dentro del `<TableBody>`. Tienen la
 * forma de una fila real, así que la tabla no salta cuando llegan los datos.
 */
export const TableSkeletonRows = ({ rows, children }: TableSkeletonRowsProps) => (
  <>
    {Array.from({ length: rows }, (_, i) => (
      <TableRow key={i} aria-hidden="true" className="pointer-events-none">
        {children}
      </TableRow>
    ))}
  </>
);

interface SkeletonCellProps {
  /** Lo que lleva la celda real. */
  variant?: "text" | "checkbox" | "image" | "badge" | "switch" | "actions";
  /** Renglones de la celda `text`: 2 si lleva un dato secundario debajo. */
  lines?: 1 | 2;
  /** Botones de la celda `actions`. */
  count?: number;
  /** El mismo lado que el contenido real. */
  align?: "left" | "center" | "right";
  /** Ancho (y alto, si hace falta) del bloque gris. */
  className?: string;
  /** Clases de la celda: las de la columna real si se oculta en pantallas chicas. */
  cellClassName?: string;
}

const SHAPE = {
  text: "h-4 w-24",
  checkbox: "h-4 w-4 rounded-sm",
  image: "h-12 w-12 rounded",
  badge: "h-5 w-16 rounded-full",
  switch: "h-6 w-11 rounded-full",
  actions: "h-9 w-10",
};

/** Una celda de `TableSkeletonRows`, del tamaño de lo que reemplaza. */
export const SkeletonCell = ({
  variant = "text",
  lines = 1,
  count = 3,
  align = "left",
  className,
  cellClassName,
}: SkeletonCellProps) => (
  <TableCell className={cn(variant === "checkbox" && "pr-0", cellClassName)}>
    <div
      className={cn(
        "flex gap-2",
        variant === "text" && "flex-col gap-1",
        align === "center" && (variant === "text" ? "items-center" : "justify-center"),
        align === "right" && (variant === "text" ? "items-end" : "justify-end"),
      )}
    >
      {Array.from({ length: variant === "actions" ? count : 1 }, (_, i) => (
        <Skeleton key={i} className={cn("shrink-0", TONE, SHAPE[variant], className)} />
      ))}
      {variant === "text" && lines === 2 && <Skeleton className={cn("h-3 w-20", TONE)} />}
    </div>
  </TableCell>
);
