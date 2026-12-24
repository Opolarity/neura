import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { StockShortage } from "../utils/stockShortage";

interface StockShortageModalProps {
  shortage: StockShortage | null;
  onClose: () => void;
}

/** Prendas que impiden pasar la venta a una situación que descuenta stock. */
export const StockShortageModal = ({ shortage, onClose }: StockShortageModalProps) => {
  const items = shortage?.items ?? [];
  const totalMissing = items.reduce((sum, item) => sum + item.missing, 0);

  return (
    <Dialog open={shortage !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-[760px]">
        <DialogHeader>
          <DialogTitle>
            No alcanza el stock para pasar la venta a {shortage?.situationName}
          </DialogTitle>
          <DialogDescription>
            {items.length === 1 ? "Falta stock de 1 prenda" : `Falta stock de ${items.length} prendas`}
            {totalMissing === 1 ? " (1 unidad)" : ` (${totalMissing} unidades)`}. No se cambió el
            estado de la venta ni se descontó stock.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border">
          <Table containerClassName="flex-1 min-h-0">
            <TableHeader>
              <TableRow>
                <TableHead>Prenda</TableHead>
                <TableHead>Almacén</TableHead>
                <TableHead className="text-right">En la venta</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead className="text-right">Falta</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={`${item.variationId}-${item.warehouse}`}>
                  <TableCell className="text-sm">
                    <div className="font-medium">
                      {item.productName}
                      {item.terms ? ` (${item.terms})` : ""}
                    </div>
                    <div className="text-muted-foreground">{item.sku ?? "—"}</div>
                  </TableCell>
                  <TableCell className="text-sm">{item.warehouse}</TableCell>
                  <TableCell className="text-right">{item.required}</TableCell>
                  <TableCell className="text-right">{item.available}</TableCell>
                  <TableCell className="text-right font-medium text-destructive">
                    {item.missing}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <DialogFooter>
          <Button type="button" onClick={onClose}>
            Entendido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
