import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableStatusRow } from "@/shared/components/table-loading";
import { formatDateDisplay } from "@/shared/utils/date";
import type {
  PendingReceptionItem,
  PendingReceptionRow,
} from "../../types/FranchisePendingReception.types";

interface FranchisePendingItemsModalProps {
  row: PendingReceptionRow | null;
  storeName: string;
  items: PendingReceptionItem[];
  loading: boolean;
  onClose: () => void;
}

/**
 * Detalle de un pedido: qué productos le faltan aceptar al franquiciado.
 * Las líneas pendientes vienen primero desde el SP.
 */
const FranchisePendingItemsModal = ({
  row,
  storeName,
  items,
  loading,
  onClose,
}: FranchisePendingItemsModalProps) => {
  const navigate = useNavigate();

  return (
    <Dialog open={!!row} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            Pedido #{row?.orderId} · {storeName}
          </DialogTitle>
          <DialogDescription>
            {row
              ? `Enviado el ${formatDateDisplay(row.sentAt)} · ${row.linesPending} de ${row.linesTotal} líneas pendientes de aceptar`
              : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-hidden rounded-md border">
          <TableLoadingArea loading={loading} rowCount={items.length}>
            <Table containerClassName="max-h-[55vh]">
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead className="text-center">Enviado</TableHead>
                  <TableHead className="text-center">Recibido</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableStatusRow
                  loading={loading}
                  rowCount={items.length}
                  colSpan={5}
                  skeletonRows={5}
                  skeleton={
                    <>
                      <SkeletonCell />
                      <SkeletonCell className="w-40" />
                      <SkeletonCell align="center" />
                      <SkeletonCell align="center" />
                      <SkeletonCell variant="badge" />
                    </>
                  }
                  empty="El pedido no tiene productos"
                />
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-sm">{item.sku ?? "-"}</TableCell>
                    <TableCell className="font-medium">{item.productName}</TableCell>
                    <TableCell className="text-center tabular-nums">{item.quantity}</TableCell>
                    <TableCell className="text-center tabular-nums">
                      {item.received ?? "-"}
                    </TableCell>
                    <TableCell>
                      {item.pending ? (
                        <Badge variant="warning">Pendiente</Badge>
                      ) : (item.received ?? 0) < item.quantity ? (
                        // Aceptada con menos unidades: la diferencia se
                        // confirma en la bandeja de cantidades, no aquí.
                        <Badge variant="info">Con diferencia</Badge>
                      ) : (
                        <Badge variant="success">Aceptado</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableLoadingArea>
        </div>

        <div className="flex justify-end">
          <Button
            variant="outline"
            onClick={() => row && navigate(`/sales/edit/${row.orderId}`)}
            disabled={!row}
          >
            Ir a la venta
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FranchisePendingItemsModal;
