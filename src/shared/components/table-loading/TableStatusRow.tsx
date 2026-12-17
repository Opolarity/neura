import { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { TableCell, TableRow } from "@/components/ui/table";

interface TableStatusRowProps {
  loading: boolean;
  rowCount: number;
  colSpan: number;
  loadingMessage: string;
  /** Lo que se ve sin resultados: un texto, o un texto con su botón. */
  empty: ReactNode;
}

/**
 * Primera fila del `<TableBody>`: dice «Cargando...» o que no hay resultados sin
 * quitar la cabecera. Con filas en la tabla no pinta nada.
 */
export const TableStatusRow = ({ loading, rowCount, colSpan, loadingMessage, empty }: TableStatusRowProps) => {
  if (rowCount > 0) return null;

  return (
    <TableRow>
      <TableCell colSpan={colSpan} className="py-8 text-center">
        {loading ? (
          <div className="flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            {loadingMessage}
          </div>
        ) : (
          <div className="text-muted-foreground">{empty}</div>
        )}
      </TableCell>
    </TableRow>
  );
};
