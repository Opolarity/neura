import { TableCell, TableRow } from "@/components/ui/table";

/** Fila de "sin resultados", como en el resto de listados. */
export const EmptyRow = ({ colSpan, label }: { colSpan: number; label: string }) => (
  <TableRow>
    <TableCell colSpan={colSpan} className="text-center text-muted-foreground p-10">
      {label}
    </TableCell>
  </TableRow>
);

export const Dash = () => <span className="text-muted-foreground text-sm">—</span>;
