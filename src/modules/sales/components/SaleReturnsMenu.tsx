import { useState } from "react";
import { ArrowLeftRight, ChevronDown, History, RotateCcw, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SkeletonBlock } from "@/shared/components/page-skeleton";
import { useReturnableOrder } from "@/modules/returns/hooks/useReturnableOrder";
import type { ReturnableOrder } from "@/modules/returns/types/Returns.types";
import {
  getSaleReturnChoices,
  isSelectable,
  type ReturnChoice,
} from "@/modules/returns/utils/returnableOrder";
import type { SaleReturn } from "../types/Sales.types";
import { NewSaleReturnModal } from "./NewSaleReturnModal";
import { SalesReturnsModal } from "./SalesReturnsModal";

const ICONS = { DVT: RotateCcw, DVP: Undo2, CAM: ArrowLeftRight };

interface SaleReturnsMenuProps {
  orderId: number;
  returns: SaleReturn[];
  /** El pedido admite un cambio o devolución y el usuario puede registrarlo. */
  canCreate: boolean;
  /** La venta tiene cambios sin guardar: se perderían al recargarla. */
  hasUnsavedChanges: boolean;
  /** Se registró uno: la venta tiene que volver a leerse. */
  onCreated: () => void;
}

/** Cancelar, devolver o cambiar esta venta, y ver lo ya registrado, sin salir de ella. */
export const SaleReturnsMenu = ({
  orderId,
  returns,
  canCreate,
  hasUnsavedChanges,
  onCreated,
}: SaleReturnsMenuProps) => {
  const { order, loading, reload } = useReturnableOrder(canCreate ? orderId : null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [picked, setPicked] = useState<{ order: ReturnableOrder; choice: ReturnChoice } | null>(null);

  const notice = hasUnsavedChanges
    ? "La venta tiene cambios sin guardar. Actualízala primero."
    : loading
      ? null
      : !order
        ? "No se pudo revisar el pedido. Vuelve a abrir el menú."
        : !isSelectable(order)
          ? "Este pedido ya no tiene nada por cambiar o devolver."
          : null;

  return (
    <>
      {canCreate ? (
        <DropdownMenu onOpenChange={(open) => open && !loading && !order && reload()}>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" className="gap-2">
              Cambios y devoluciones
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-w-[min(20rem,calc(100vw-2rem))]">
            {notice ? (
              <p className="px-2 py-1.5 text-sm text-muted-foreground">{notice}</p>
            ) : loading || !order ? (
              <div className="space-y-2 p-2" aria-busy="true">
                {Array.from({ length: 3 }, (_, i) => (
                  <SkeletonBlock key={i} className="h-5 w-48" />
                ))}
              </div>
            ) : (
              getSaleReturnChoices(order).map((choice) => {
                const Icon = ICONS[choice.code];
                return (
                  <DropdownMenuItem
                    key={choice.key}
                    disabled={!!choice.blocked}
                    onClick={() => setPicked({ order, choice })}
                    className="items-start gap-2"
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {choice.title}
                      {choice.blocked && <span className="block text-xs">{choice.blocked}</span>}
                    </span>
                  </DropdownMenuItem>
                );
              })
            )}
            {returns.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setHistoryOpen(true)} className="gap-2">
                  <History className="h-4 w-4" />
                  Ver registrados ({returns.length})
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button type="button" variant="outline" onClick={() => setHistoryOpen(true)}>
          Cambios y devoluciones
        </Button>
      )}

      <SalesReturnsModal
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        orderId={orderId}
        returns={returns}
      />
      {picked && (
        <NewSaleReturnModal
          order={picked.order}
          choice={picked.choice}
          onClose={() => setPicked(null)}
          onCreated={() => {
            setPicked(null);
            reload();
            onCreated();
          }}
        />
      )}
    </>
  );
};
