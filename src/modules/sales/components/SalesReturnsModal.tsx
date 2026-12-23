import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SkeletonBlock } from "@/shared/components/page-skeleton";
import { CreateReturnForm } from "@/modules/returns/components/returns/CreateReturnForm";
import { ReturnChoices } from "@/modules/returns/components/returns/ReturnChoices";
import { useCreateReturn } from "@/modules/returns/hooks/useCreateReturn";
import { getReturnLabels } from "@/modules/returns/utils/returnLabels";
import { getSaleReturnChoices, isSelectable } from "@/modules/returns/utils/returnableOrder";
import { situationVariant } from "@/modules/returns/utils/returnSituation";
import { SaleReturn, SaleReturnProduct } from "../types/Sales.types";
import { formatCurrency } from "../utils";
import { formatDateTime } from "@/shared/utils/date";

interface SalesReturnsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId?: number | null;
  returns: SaleReturn[];
  /** El pedido admite un cambio o devolución y el usuario puede registrarlo. */
  canCreate: boolean;
  /** La venta tiene cambios sin guardar: se perderían al recargarla. */
  hasUnsavedChanges: boolean;
  /** Se registró uno: la venta tiene que volver a leerse. */
  onCreated: () => void;
}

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

/** Lo que ya se registró en la venta; arriba, lo que se puede registrar ahora. */
const HistoryContent = ({
  orderId,
  returns,
  onClose,
  children,
}: {
  orderId?: number | null;
  returns: SaleReturn[];
  onClose: () => void;
  children?: React.ReactNode;
}) => {
  const navigate = useNavigate();
  const sorted = [...returns].sort((a, b) => b.id - a.id);

  return (
    <DialogContent className="sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>Cambios y devoluciones</DialogTitle>
        <DialogDescription>
          {orderId ? `Pedido #${orderId}` : "Registrados en esta venta."}
        </DialogDescription>
      </DialogHeader>

      <div className="max-h-[65vh] space-y-4 overflow-y-auto px-1 py-1">
        {children}
        {sorted.length > 0 && children && <p className="pt-2 text-sm font-medium">Ya registrados</p>}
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

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cerrar
        </Button>
      </DialogFooter>
    </DialogContent>
  );
};

/**
 * Registrar un cambio o devolución de esta venta sin salir de ella: primero las
 * opciones y, al tocar una, el formulario en el mismo pop-up.
 */
const NewReturnContent = ({
  orderId,
  returns,
  onBack,
  onCreated,
  onSavingChange,
  onClose,
}: {
  orderId: number;
  returns: SaleReturn[];
  onBack: () => void;
  onCreated: () => void;
  onSavingChange: (saving: boolean) => void;
  onClose: () => void;
}) => {
  const state = useCreateReturn({ orderId, onCreated });
  const { loading, saving, pickedOrder, selectedOrder, returnTypes, returnTypeCode, parentReturnId } = state;

  useEffect(() => {
    onSavingChange(saving);
    return () => onSavingChange(false);
  }, [saving, onSavingChange]);

  if (selectedOrder) {
    const labels = getReturnLabels(returnTypeCode);
    const title =
      returnTypeCode === "DVT"
        ? "Cancelar toda la venta"
        : returnTypeCode === "DVP"
          ? "Nueva devolución parcial"
          : labels.newTitle;
    return (
      <DialogContent
        className="flex max-h-[92dvh] max-w-6xl flex-col gap-4"
        // Un clic fuera perdería lo escrito.
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Pedido #{orderId}
            {parentReturnId && `, desde el cambio #${parentReturnId}`}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-1 py-1">
          <CreateReturnForm state={state} embedded />
        </div>
        <DialogFooter className="gap-2 sm:space-x-0">
          <Button type="button" variant="outline" onClick={onBack} disabled={saving}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver
          </Button>
          <Button type="submit" form="return-form" disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {labels.createAction}
          </Button>
        </DialogFooter>
      </DialogContent>
    );
  }

  return (
    <HistoryContent orderId={orderId} returns={returns} onClose={onClose}>
      {loading ? (
        <div className="grid gap-2 sm:grid-cols-3" aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => (
            <SkeletonBlock key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : !pickedOrder ? (
        <p className="text-sm text-muted-foreground">
          No se pudo revisar qué se puede devolver de este pedido. Cierra la ventana y vuelve a intentarlo.
        </p>
      ) : !isSelectable(pickedOrder) ? (
        <p className="text-sm text-muted-foreground">Este pedido ya no tiene nada por cambiar o devolver.</p>
      ) : (
        <ReturnChoices
          order={pickedOrder}
          choices={getSaleReturnChoices(pickedOrder)}
          returnTypes={returnTypes}
          confirmingKey={state.confirmingKey}
          onChoose={state.handleChoose}
        />
      )}
    </HistoryContent>
  );
};

export const SalesReturnsModal = ({
  open,
  onOpenChange,
  orderId,
  returns,
  canCreate,
  hasUnsavedChanges,
  onCreated,
}: SalesReturnsModalProps) => {
  // «Volver» empieza de cero: nada de lo elegido en una opción pasa a la otra.
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);

  const close = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      {open &&
        (canCreate && orderId && !hasUnsavedChanges ? (
          <NewReturnContent
            key={attempt}
            orderId={orderId}
            returns={returns}
            onBack={() => setAttempt((n) => n + 1)}
            onCreated={() => {
              close();
              onCreated();
            }}
            onSavingChange={setSaving}
            onClose={close}
          />
        ) : (
          <HistoryContent orderId={orderId} returns={returns} onClose={close}>
            {canCreate && (
              <p className="text-sm text-muted-foreground">
                La venta tiene cambios sin guardar. Actualízala primero para registrar un cambio o devolución.
              </p>
            )}
          </HistoryContent>
        ))}
    </Dialog>
  );
};
