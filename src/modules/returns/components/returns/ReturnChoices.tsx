import { Loader2 } from "lucide-react";
import { cn } from "@/shared/utils/utils";
import type { ReturnableOrder, ReturnType } from "../../types/Returns.types";
import { getReturnChoices, type ReturnChoice } from "../../utils/returnableOrder";

interface ReturnChoicesProps {
  order: ReturnableOrder;
  /** Por omisión, las de getReturnChoices. */
  choices?: ReturnChoice[];
  returnTypes: ReturnType[];
  /** Opción que se está abriendo; mientras tanto no se puede tocar otra. */
  confirmingKey: string | null;
  onChoose: (choice: ReturnChoice) => void;
}

/** Lo que se puede hacer con el pedido elegido: tocar una opción abre el formulario. */
export const ReturnChoices = ({
  order,
  choices = getReturnChoices(order),
  returnTypes,
  confirmingKey,
  onChoose,
}: ReturnChoicesProps) => (
  <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label={`Opciones del pedido #${order.id}`}>
    {choices.map((choice) => {
      const type = returnTypes.find((t) => t.code === choice.code);
      if (!type) return null;
      return (
        <button
          key={choice.key}
          type="button"
          disabled={!!choice.blocked || confirmingKey !== null}
          onClick={() => onChoose(choice)}
          className={cn(
            "flex items-start justify-between gap-2 rounded-lg border bg-background p-3 text-left ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            choice.blocked ? "cursor-not-allowed text-muted-foreground" : "enabled:hover:border-primary",
          )}
        >
          <span className="space-y-1">
            <span className="block text-sm font-medium">{choice.title ?? type.name}</span>
            <span className="block text-xs text-muted-foreground">{choice.blocked ?? choice.detail}</span>
          </span>
          {confirmingKey === choice.key && <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
        </button>
      );
    })}
  </div>
);
