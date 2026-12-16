import { ImageIcon, Mic } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";

interface Props {
  images: boolean;
  audio: boolean;
  canManage: boolean;
  saving: boolean;
  onChange: (change: { images?: boolean; audio?: boolean }) => void;
}

/**
 * Qué más entiende el bot, además de los mensajes escritos. Vale para todas las
 * redes. Leer y responder mensajes no se apaga aquí, y el modelo de IA lo
 * asigna Neura: el negocio no lo elige.
 */
export const BotMediaCard = ({ images, audio, canManage, saving, onChange }: Props) => {
  const options = [
    {
      key: "images" as const,
      Icon: ImageIcon,
      label: "Analizar imágenes",
      hint: "El bot entiende las fotos, capturas y PDF que mandan tus clientes.",
      checked: images,
    },
    {
      key: "audio" as const,
      Icon: Mic,
      label: "Escuchar audios",
      hint: "El bot transcribe las notas de voz y responde lo que dicen.",
      checked: audio,
    },
  ];

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-5">
        <div>
          <p className="font-semibold">Qué entiende el bot</p>
          <p className="text-sm text-muted-foreground">
            El bot siempre lee y responde mensajes escritos. Esto vale para todas las redes donde esté activado.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {options.map(({ key, Icon, label, hint, checked }) => (
            <label key={key} className="flex items-start justify-between gap-3 rounded-md border px-3 py-2 text-sm">
              <span className="flex min-w-0 items-start gap-2">
                <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="min-w-0">
                  <span className="block font-medium">{label}</span>
                  <span className="block text-[11px] text-muted-foreground">{hint}</span>
                </span>
              </span>
              <Switch
                checked={checked}
                onCheckedChange={(value) => onChange({ [key]: value })}
                disabled={!canManage || saving}
                aria-label={label}
              />
            </label>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
