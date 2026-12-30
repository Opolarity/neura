import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PriceRuleFormData } from "../../types/priceRule.types";
import { LabelRow, OptionalBadge } from "./OptionalBadge";

interface BotSectionProps {
  formData: PriceRuleFormData;
  updateField: <K extends keyof PriceRuleFormData>(
    field: K,
    value: PriceRuleFormData[K]
  ) => void;
  isConsignmentPromo: boolean;
}

/**
 * Lo que usa solo el bot de WhatsApp, separado de los textos de la tienda. El
 * mensaje es texto plano: WhatsApp no muestra HTML. El bot lo envía tal cual,
 * con el link de abajo. Vacío, el bot cuenta la promoción con sus palabras a
 * partir de la descripción.
 */
export const BotSection = ({
  formData,
  updateField,
  isConsignmentPromo,
}: BotSectionProps) => {
  if (isConsignmentPromo) {
    return (
      <p className="text-sm text-muted-foreground">
        El bot no ofrece promociones de consignación.
      </p>
    );
  }

  const message = formData.bot_message.trim();
  const link = formData.landing_url.trim();

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <LabelRow>
          <Label htmlFor="bot_message">Mensaje del bot</Label>
          <OptionalBadge />
        </LabelRow>
        <Textarea
          id="bot_message"
          rows={5}
          placeholder="Ej: 👕 Llévate 2 polos por S/99, puedes combinar los modelos que más te gusten"
          value={formData.bot_message}
          onChange={(e) => updateField("bot_message", e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Si un cliente pregunta por esta promoción, el bot envía este texto tal
          cual, con sus emojis y saltos de línea. Vacío: usa la descripción.
        </p>
        {message && (
          <div className="rounded-md border bg-muted/30 px-3 py-2">
            <p className="mb-1 text-xs text-muted-foreground">
              Ejemplo en el chat
            </p>
            <p className="whitespace-pre-line break-words text-sm">
              {link && !message.includes(link) ? `${message}\n🔗 ${link}` : message}
            </p>
          </div>
        )}
      </div>

      {/* T-718: el bot manda este link cuando el cliente pregunta por esta
          promoción, en vez del link de la categoría, que muestra todo el rubro
          y no solo los productos de la oferta. */}
      <div className="space-y-2">
        <LabelRow>
          <Label htmlFor="landing_url">Página de la promoción</Label>
          <OptionalBadge />
        </LabelRow>
        <Input
          id="landing_url"
          placeholder="Ej: https://overtake.com.pe/p/3-x-99"
          value={formData.landing_url}
          onChange={(e) => updateField("landing_url", e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          El bot envía este link debajo del mensaje, si el mensaje no lo trae.
        </p>
      </div>
    </div>
  );
};
