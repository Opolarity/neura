import type { CSSProperties } from "react";
import { HexColorInput, HexColorPicker } from "react-colorful";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { siteThemeVars } from "@/modules/ecommerce/editor/lib/site-theme";
import { toFullHex, useSiteColors, type SiteColorKey } from "../hooks/useSiteColors";

interface SiteColorsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** El color de la tienda mientras no se elige uno (globals.css del ecommerce). */
const DEFAULT_COLOR = "#8bc34a";

const FIELDS: { key: SiteColorKey; label: string; help: string }[] = [
  {
    key: "SitePrimaryColor",
    label: "Color primario",
    help: "Botones, insignias y elementos destacados.",
  },
  {
    key: "SiteSecondaryColor",
    label: "Color secundario",
    help: "Fondo al pasar el cursor (hover).",
  },
];

const SiteColorsModal = ({ isOpen, onClose }: SiteColorsModalProps) => {
  const { colors, loading, saving, hasChanges, hasCustomColors, setColor, reset, save } =
    useSiteColors(isOpen, onClose);

  // Las mismas variables que calcula la tienda, texto legible incluido.
  const previewVars = siteThemeVars({
    SitePrimaryColor: toFullHex(colors.SitePrimaryColor) || DEFAULT_COLOR,
    SiteSecondaryColor: toFullHex(colors.SiteSecondaryColor) || DEFAULT_COLOR,
  }) as CSSProperties;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Colores de la web</DialogTitle>
          <DialogDescription>
            Se aplican a toda la tienda. Los bloques con un color propio en el
            editor de sitio lo conservan.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-5 pt-2">
            <div className="grid gap-5 sm:grid-cols-2">
              {FIELDS.map(({ key, label, help }) => {
                const value = colors[key] || DEFAULT_COLOR;
                return (
                  <div key={key} className="space-y-2">
                    <div>
                      <Label htmlFor={key}>{label}</Label>
                      <p className="text-xs text-muted-foreground">{help}</p>
                    </div>
                    <div className="[&_.react-colorful]:h-40 [&_.react-colorful]:w-full">
                      <HexColorPicker
                        color={value}
                        onChange={(color) => setColor(key, color)}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden
                        className="h-9 w-9 shrink-0 rounded-md border border-input"
                        style={{ backgroundColor: value }}
                      />
                      <HexColorInput
                        id={key}
                        prefixed
                        color={value}
                        onChange={(color) => setColor(key, color)}
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm uppercase tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Vista previa</p>
              <div
                className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-white p-4"
                style={previewVars}
              >
                <span className="rounded-md bg-[hsl(var(--primary))] px-4 py-2 text-sm font-medium text-[hsl(var(--primary-foreground))]">
                  Agregar al carrito
                </span>
                <span className="rounded-md bg-[hsl(var(--accent))] px-4 py-2 text-sm font-medium text-[hsl(var(--accent-foreground))]">
                  Menú con el cursor encima
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="ghost"
                onClick={reset}
                disabled={saving || !hasCustomColors}
              >
                Restablecer
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" onClick={onClose} disabled={saving}>
                  Cancelar
                </Button>
                <Button onClick={save} disabled={saving || !hasChanges}>
                  {saving ? "Guardando..." : "Guardar"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default SiteColorsModal;
