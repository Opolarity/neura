import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CreateReturnForm } from "@/modules/returns/components/returns/CreateReturnForm";
import ReturnFormSkeleton from "@/modules/returns/components/returns/ReturnFormSkeleton";
import { useCreateReturn } from "@/modules/returns/hooks/useCreateReturn";
import type { ReturnableOrder } from "@/modules/returns/types/Returns.types";
import { getReturnLabels } from "@/modules/returns/utils/returnLabels";
import type { ReturnChoice } from "@/modules/returns/utils/returnableOrder";

interface NewSaleReturnModalProps {
  order: ReturnableOrder;
  /** Lo elegido en el menú: el formulario se abre directo con eso. */
  choice: ReturnChoice;
  onClose: () => void;
  onCreated: () => void;
}

/** Registrar un cambio o devolución de una venta sin salir de ella. */
export const NewSaleReturnModal = ({ order, choice, onClose, onCreated }: NewSaleReturnModalProps) => {
  const state = useCreateReturn({ order, choice, onCreated, onAborted: onClose });
  const { saving, selectedOrder } = state;
  const labels = getReturnLabels(choice.code);

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent
        className="flex max-h-[92dvh] max-w-6xl flex-col gap-4"
        // Un clic fuera perdería lo escrito.
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{choice.title}</DialogTitle>
          <DialogDescription>
            Pedido #{order.id}
            {choice.code === "DVT" && ". Al aceptarse la devolución, pasa a Reembolsado."}
          </DialogDescription>
        </DialogHeader>
        {/* El envío sube por el árbol de React aunque el pop-up sea un portal: sin esto
            guardar la devolución podría enviar también la venta. */}
        <div className="min-h-0 flex-1 overflow-y-auto px-1 py-1" onSubmit={(e) => e.stopPropagation()}>
          {selectedOrder ? (
            <CreateReturnForm state={state} embedded />
          ) : (
            <ReturnFormSkeleton
              infoTitle="Información Básica"
              productsTitle="Productos a Devolver"
              summaryTitle={choice.code === "CAM" ? "Resumen de Cambio" : "Resumen de Devolución"}
            />
          )}
        </div>
        <DialogFooter className="gap-2 sm:space-x-0">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="return-form" disabled={saving || !selectedOrder}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {labels.createAction}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
