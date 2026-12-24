import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SearchInput } from "@/shared/components/search-input";
import { PaginationState } from "@/shared/components/pagination/Pagination";
import { ReturnableOrder, ReturnType } from "../../types/Returns.types";
import { NEW_RETURN_TITLES, type ReturnChoice, type ReturnTypeCode } from "../../utils/returnableOrder";
import { OrderSelectionTable } from "./OrderSelectionTable";

interface OrderSelectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Tipo ya elegido en el menú; null si se elige aquí. */
  typeCode: ReturnTypeCode | null;
  orders: ReturnableOrder[];
  pagination: PaginationState;
  loading: boolean;
  search: string;
  onSearch: (search: string) => void;
  onPageChange: (page: number) => void;
  selected: ReturnableOrder | null;
  onSelect: (order: ReturnableOrder | null) => void;
  returnTypes: ReturnType[];
  confirmingKey: string | null;
  onChoose: (choice: ReturnChoice, order: ReturnableOrder) => void;
  formatCurrency: (amount: number) => string;
}

export const OrderSelectionDialog = ({
  open,
  onOpenChange,
  typeCode,
  orders,
  pagination,
  loading,
  search,
  onSearch,
  onPageChange,
  selected,
  onSelect,
  returnTypes,
  confirmingKey,
  onChoose,
  formatCurrency,
}: OrderSelectionDialogProps) => {
  const navigate = useNavigate();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{typeCode ? NEW_RETURN_TITLES[typeCode] : "Nuevo cambio o devolución"}</DialogTitle>
          {/* Los pedidos de consignación no se listan: sus devoluciones solo las
              registra el franquiciado desde su sistema. */}
          <DialogDescription>
            Los pedidos de consignación no aparecen: sus devoluciones las registra el franquiciado.
          </DialogDescription>
        </DialogHeader>

        {/* Tope de altura con scroll interno solo del cuerpo: la cabecera y los
            botones quedan siempre a la vista. */}
        <div className="max-h-[60vh] min-w-0">
          {/* El contenido del ScrollArea es display:table y se estira con la tabla:
              en celular se saldría del diálogo. */}
          <ScrollArea className="h-full [&>[data-radix-scroll-area-viewport]>div]:!block">
            <div className="space-y-3 py-1 pl-1 pr-4">
              <p className="text-sm font-medium">
                {typeCode ? "Elige el pedido" : "Elige el pedido y qué quieres hacer"}
              </p>
              <SearchInput
                value={search}
                onSearch={onSearch}
                placeholder="Buscar por número o cliente..."
              />
              <OrderSelectionTable
                typeCode={typeCode}
                items={orders}
                pagination={pagination}
                loading={loading}
                selected={selected}
                onSelect={onSelect}
                returnTypes={returnTypes}
                confirmingKey={confirmingKey}
                onChoose={onChoose}
                onPageChange={onPageChange}
                formatCurrency={formatCurrency}
              />
            </div>
          </ScrollArea>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => navigate("/returns")}>
            Cancelar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
