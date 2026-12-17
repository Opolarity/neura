import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableSkeletonRows } from "@/shared/components/table-loading";
import { CustomerPointsMovement } from "../hooks/useCustomerPointsMovements";
import { formatDateTime } from "@/shared/utils/date";

interface CustomerPointsMovementsTableProps {
  data: CustomerPointsMovement[];
  loading: boolean;
  /** Tamaño de página elegido: cuántas filas de skeleton pintar. */
  pageSize: number;
}

const formatDate = (iso: string) => iso ? formatDateTime(iso) : "—";

export const CustomerPointsMovementsTable = ({
  data,
  loading,
  pageSize,
}: CustomerPointsMovementsTableProps) => {
  return (
    <TableLoadingArea loading={loading} rowCount={data.length} className="h-full">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>N° documento</TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead className="text-center">Movimiento</TableHead>
            <TableHead>Fecha</TableHead>
            <TableHead>Descripción</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading && data.length === 0 ? (
            <TableSkeletonRows rows={pageSize}>
              <SkeletonCell className="w-10" />
              <SkeletonCell className="w-40" />
              <SkeletonCell variant="badge" align="center" />
              <SkeletonCell />
              <SkeletonCell className="w-40" />
            </TableSkeletonRows>
          ) : data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground py-10">
                No se encontraron movimientos
              </TableCell>
            </TableRow>
          ) : (
            data.map((mov) => {
              const isPositive = mov.quantity >= 0;
              return (
                <TableRow key={mov.id}>
                  <TableCell className="font-mono">{mov.documentNumber}</TableCell>
                  <TableCell className="font-medium">{mov.fullName}</TableCell>
                  <TableCell className="text-center">
                    <Badge
                      className={
                        isPositive
                          ? "bg-success/15 text-success hover:bg-success/15"
                          : "bg-destructive/15 text-destructive hover:bg-destructive/15"
                      }
                    >
                      {isPositive ? "+" : ""}
                      {mov.quantity}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground whitespace-nowrap">
                    {formatDate(mov.createdAt)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {mov.note ?? "—"}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </TableLoadingArea>
  );
};
