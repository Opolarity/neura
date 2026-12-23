import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SearchInput } from "@/shared/components/search-input";
import { PaginationState } from "@/shared/components/pagination/Pagination";
import { cn } from "@/shared/utils/utils";
import { ReturnableOrder, ReturnType } from "../../types/Returns.types";
import {
  getExchangeOrigins,
  getPendingLabel,
  getReturnOptions,
  type ExchangeOrigin,
} from "../../utils/returnableOrder";
import { OrderSelectionTable } from "./OrderSelectionTable";
import { OrderStatusBadges } from "./OrderStatusBadges";

interface OrderSelectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orders: ReturnableOrder[];
  pagination: PaginationState;
  loading: boolean;
  search: string;
  onSearch: (search: string) => void;
  onPageChange: (page: number) => void;
  selected: ReturnableOrder | null;
  onSelect: (order: ReturnableOrder | null) => void;
  returnTypes: ReturnType[];
  selectedReturnType: string;
  onReturnTypeChange: (value: string) => void;
  /** Solo en un cambio: la venta o el cambio del que sale el producto. */
  exchangeOrigin: ExchangeOrigin | null;
  onExchangeOriginChange: (origin: ExchangeOrigin) => void;
  confirming: boolean;
  onConfirm: () => void;
  formatCurrency: (amount: number) => string;
}

interface ChoiceProps {
  id: string;
  value: string;
  title: string;
  detail?: string | null;
  disabled?: boolean;
}

const Choice = ({ id, value, title, detail, disabled }: ChoiceProps) => (
  <Label
    htmlFor={id}
    className={cn(
      "flex items-start gap-3 rounded-lg border p-3 font-normal",
      disabled ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer hover:bg-muted",
    )}
  >
    <RadioGroupItem id={id} value={value} disabled={disabled} className="mt-0.5 shrink-0" />
    <span className="space-y-1">
      <span className="block font-medium">{title}</span>
      {detail && <span className="block text-xs text-muted-foreground">{detail}</span>}
    </span>
  </Label>
);

const OPTION_DETAIL: Record<string, string> = {
  DVT: "Devuelve todo lo que queda de la venta.",
  DVP: "Devuelve solo algunos productos.",
  CAM: "Trae un producto y se lleva otro.",
};

export const OrderSelectionDialog = ({
  open,
  onOpenChange,
  orders,
  pagination,
  loading,
  search,
  onSearch,
  onPageChange,
  selected,
  onSelect,
  returnTypes,
  selectedReturnType,
  onReturnTypeChange,
  exchangeOrigin,
  onExchangeOriginChange,
  confirming,
  onConfirm,
  formatCurrency,
}: OrderSelectionDialogProps) => {
  const navigate = useNavigate();
  const selectedCode = returnTypes.find((t) => t.id.toString() === selectedReturnType)?.code ?? "";
  const origins = selected ? getExchangeOrigins(selected) : [];
  const askOrigin = selectedCode === "CAM" && origins.length > 1;
  const canConfirm = !!selected && !!selectedReturnType && (selectedCode !== "CAM" || exchangeOrigin !== null);
  const client = selected
    ? [selected.customer_name, selected.customer_lastname].filter(Boolean).join(" ").trim()
    : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Nuevo cambio o devolución</DialogTitle>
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
            {!selected ? (
              <div className="space-y-3 py-1 pl-1 pr-4">
                <p className="text-sm font-medium">Elige el pedido</p>
                <SearchInput
                  value={search}
                  onSearch={onSearch}
                  placeholder="Buscar por número o cliente..."
                />
                <OrderSelectionTable
                  items={orders}
                  pagination={pagination}
                  loading={loading}
                  onSelect={onSelect}
                  onPageChange={onPageChange}
                  formatCurrency={formatCurrency}
                />
              </div>
            ) : (
              <div className="space-y-5 py-1 pl-1 pr-4">
                <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium [overflow-wrap:anywhere]">
                      Pedido #{selected.id}
                      {client && ` · ${client}`}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatCurrency(selected.total)} · Por devolver: {getPendingLabel(selected).toLowerCase()}
                    </p>
                    <OrderStatusBadges order={selected} />
                  </div>
                  <Button variant="outline" size="sm" onClick={() => onSelect(null)} disabled={confirming}>
                    Elegir otro pedido
                  </Button>
                </div>

                <div className="space-y-2">
                  <p id="return-option-label" className="text-sm font-medium">¿Qué quieres hacer?</p>
                  <RadioGroup
                    value={selectedReturnType}
                    onValueChange={onReturnTypeChange}
                    aria-labelledby="return-option-label"
                    className="sm:grid-cols-3"
                  >
                    {getReturnOptions(selected).map(({ code, blocked }) => {
                      const type = returnTypes.find((t) => t.code === code);
                      return (
                        type && (
                          <Choice
                            key={code}
                            id={`return-option-${code}`}
                            value={type.id.toString()}
                            title={type.name}
                            detail={blocked ?? OPTION_DETAIL[code]}
                            disabled={!!blocked}
                          />
                        )
                      );
                    })}
                  </RadioGroup>
                </div>

                {askOrigin && (
                  <div className="space-y-2">
                    <p id="exchange-origin-label" className="text-sm font-medium">¿Qué producto trae el cliente?</p>
                    <RadioGroup
                      value={exchangeOrigin === null ? "" : String(exchangeOrigin)}
                      onValueChange={(v) => onExchangeOriginChange(v === "order" ? "order" : Number(v))}
                      aria-labelledby="exchange-origin-label"
                    >
                      {origins.map((origin) => (
                        <Choice
                          key={origin}
                          id={`exchange-origin-${origin}`}
                          value={String(origin)}
                          title={origin === "order" ? "Un producto de la venta" : `Un producto que recibió en el cambio #${origin}`}
                          detail={selected.exchanges.find((e) => e.return_id === origin)?.products}
                        />
                      ))}
                    </RadioGroup>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => navigate("/returns")}>
            Cancelar
          </Button>
          <Button onClick={onConfirm} disabled={!canConfirm || confirming}>
            {confirming && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Continuar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
