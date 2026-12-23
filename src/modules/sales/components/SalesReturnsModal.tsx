import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SaleReturn, SaleReturnProduct } from "../types/Sales.types";
import { formatCurrency } from "../utils";
import { formatDateTime } from "@/shared/utils/date";
import { useNavigate } from "react-router-dom";

interface SalesReturnsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId?: number | null;
  returns: SaleReturn[];
}

const situationVariant = (code: string | null): BadgeProps["variant"] => {
  if (code?.includes("PHY")) return "success";
  if (code?.includes("VIR")) return "warning";
  return "destructive-soft";
};

const returnTitle = (ret: SaleReturn) =>
  ret.return_type_name ||
  (ret.products.some((p) => p.output) ? "Cambio" : "Devolución");

const ProductLines = ({
  title,
  products,
}: {
  title: string;
  products: SaleReturnProduct[];
}) => {
  if (products.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      {products.map((p) => {
        const amount = p.product_amount ?? 0;
        return (
          <div
            key={p.id}
            className="flex items-start justify-between gap-3 rounded bg-muted px-2 py-1 text-sm"
          >
            <span className="min-w-0 break-words">
              {p.product_name}
              {p.variation_terms.length > 0 &&
                ` — ${p.variation_terms.join(" / ")}`}
              {p.sku && (
                <span className="ml-1 text-xs text-muted-foreground">
                  ({p.sku})
                </span>
              )}
            </span>
            <span className="shrink-0 text-right">
              <span className="mr-2 text-xs text-muted-foreground">
                {p.return_quantity} × {formatCurrency(amount)}
              </span>
              <span className="font-medium">
                {formatCurrency(p.return_quantity * amount)}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const SalesReturnsModal = ({
  open,
  onOpenChange,
  orderId,
  returns,
}: SalesReturnsModalProps) => {
  const navigate = useNavigate();
  const sorted = [...returns].sort((a, b) => b.id - a.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Cambios y devoluciones</DialogTitle>
          <DialogDescription>
            {orderId ? `Registrados en el pedido #${orderId}.` : "Registrados en esta venta."}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
          {sorted.map((ret) => {
            // Los importes negativos salen de caja hacia el cliente.
            const payments = ret.payments.filter((p) => p.amount !== 0);
            return (
              <div key={ret.id} className="space-y-3 rounded-lg border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">
                      {returnTitle(ret)} #{ret.id}
                    </span>
                    {ret.return_situation_name && (
                      <Badge variant={situationVariant(ret.return_situation_code)}>
                        {ret.return_situation_name}
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(ret.created_at)}
                  </span>
                </div>

                {ret.reason?.trim() && (
                  <p className="break-words text-sm">
                    <span className="text-muted-foreground">Motivo: </span>
                    {ret.reason}
                  </p>
                )}

                <ProductLines
                  title="El cliente devolvió"
                  products={ret.products.filter((p) => !p.output)}
                />
                <ProductLines
                  title="El cliente se llevó"
                  products={ret.products.filter((p) => p.output)}
                />

                {ret.shipping_return && (
                  <p className="text-sm">Incluye la devolución del envío.</p>
                )}

                <div className="space-y-1 border-t pt-3 text-sm">
                  {payments.length === 0 ? (
                    <p className="text-muted-foreground">Sin movimiento de dinero</p>
                  ) : (
                    payments.map((p) => (
                      <div key={p.id} className="flex justify-between gap-3">
                        <span>
                          {p.amount < 0
                            ? "Dinero devuelto al cliente"
                            : "Dinero cobrado al cliente"}
                          {p.payment_method_name && (
                            <span className="text-muted-foreground">
                              {" "}
                              · {p.payment_method_name}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 font-semibold">
                          {formatCurrency(Math.abs(p.amount))}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/returns/edit/${ret.id}`)}
                  >
                    Ver detalle
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
};
