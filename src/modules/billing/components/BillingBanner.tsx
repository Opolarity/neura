import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/shared/components/WhatsAppIcon";
import { useBillingStatus } from "../hooks/useBillingStatus";

/**
 * Franja roja de pago pendiente (cobros de OPOLARITY Tasks). Solo avisa: sin
 * bloqueo, sin botón de cerrar. Si no hay cobro vencido no renderiza nada.
 */
export const BillingBanner = () => {
  const { overdue, message, whatsappPhone, whatsappUrl } = useBillingStatus();

  if (!overdue) return null;

  return (
    <div
      role="alert"
      className="shrink-0 bg-destructive text-destructive-foreground px-4 py-2 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm"
    >
      <div className="flex items-start sm:items-center gap-2 flex-1 min-w-0">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
        <p className="font-medium break-words">{message}</p>
      </div>

      {whatsappUrl && (
        <Button asChild size="sm" variant="secondary" className="self-start sm:self-auto shrink-0">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon />
            {whatsappPhone ? `WhatsApp +${whatsappPhone}` : "WhatsApp"}
          </a>
        </Button>
      )}
    </div>
  );
};
