import { ReactNode } from "react";
import { TableCell, TableRow } from "@/components/ui/table";
import { TableSkeletonRows } from "./TableSkeletonRows";

interface TableStatusRowProps {
  loading: boolean;
  rowCount: number;
  colSpan: number;
  /** Las celdas de una fila de carga (`SkeletonCell`), en el orden de la cabecera. */
  skeleton: ReactNode;
  /** Cuántas filas de carga: el tamaño de página elegido. */
  skeletonRows: number;
  /** Lo que se ve sin resultados: un texto, o un texto con su botón. */
  empty: ReactNode;
}

/**
 * Lo primero del `<TableBody>`: las filas de skeleton de la primera carga, o que
 * no hay resultados, sin quitar la cabecera. Con filas en la tabla no pinta nada.
 */
export const TableStatusRow = ({
  loading,
  rowCount,
  colSpan,
  skeleton,
  skeletonRows,
  empty,
}: TableStatusRowProps) => {
  if (rowCount > 0) return null;
  if (loading) return <TableSkeletonRows rows={skeletonRows}>{skeleton}</TableSkeletonRows>;

  return (
    <TableRow>
      <TableCell colSpan={colSpan} className="py-8 text-center">
        <div className="text-muted-foreground">{empty}</div>
      </TableCell>
    </TableRow>
  );
};
