import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {Dialog,DialogContent,DialogHeader,DialogTitle,
} from "@/components/ui/dialog";
import type { PromoWeb } from "@/modules/products/services/products.service";
import {
  ColorField,
  parseColor,
  rgbaToHex6,
} from "@/modules/ecommerce/editor/components/color-field";

// EL SELECTOR DEL EDITOR DEVUELVE rgba(...). UN COLOR OPACO SE GUARDA EN HEX,
// QUE ES LO QUE LEE EL SELECTOR NATIVO DE LA FICHA DEL PRODUCTO; SOLO UN COLOR
// CON TRANSPARENCIA SE GUARDA EN rgba, PORQUE EL HEX DE SEIS DIGITOS NO LA LLEVA.
const toStoredColor = (value: string) => {
  const rgba = parseColor(value);
  return rgba.a < 1 ? value : `#${rgbaToHex6(rgba)}`;
};

// TIPOS DE DATOS QUE EL MODAL RECIBE DESDE LA PAGINA
interface PromotionalTextModalProps {
  web: PromoWeb; // WEB CUYA FRANJA SE EDITA (UNA OPCION DEL MENU POR WEB)
  isOpen: boolean; // TRUE O FALSE PARA VER O NO EL MODAL
  onClose: () => void; //CERRAR
  selectedCount: number;
  onSave: (
    web: PromoWeb,
    promoText: string,
    bgColor: string,
    textColor: string,
  ) => Promise<void>; //GUARDAR
  onRemove: (web: PromoWeb) => Promise<void>; //QUITAR LA FRANJA DE UNA WEB
}

// CADA WEB TIENE SU PROPIA FRANJA (S-393): LA MAYORISTA NO USA LA MINORISTA
const WEB_LABELS: Record<PromoWeb, string> = {
  retail: "minorista",
  wholesale: "mayorista",
};

const PromotionalTextModal = ({
  web,
  isOpen,
  onClose,
  selectedCount,
  onSave,
  onRemove,
}: PromotionalTextModalProps) => {
  // USE ESTATE
  const [promoText, setPromoText] = useState("Texto promocional");
  const [bgColor, setBgColor] = useState("#000000");
  const [textColor, setTextColor] = useState("#ffffff");
  const [isSaving, setIsSaving] = useState(false);

  const resetForm = () => {
    setPromoText("Texto promocional");setBgColor("#000000");setTextColor("#ffffff");
  };

  // EJECUTA EL GUARDADO (O EL QUITADO) Y CIERRA EL MODAL AL TERMINAR
  const run = async (action: () => Promise<void>) => {
    setIsSaving(true);
    try {
      await action();
      onClose(); // CIERRA EL MODAL SI TODO SALIO BIEN
    } finally {
      resetForm();
      setIsSaving(false);
    }
  };
  const handleSave = () => run(() => onSave(web, promoText, bgColor, textColor));
  const handleRemove = () => run(() => onRemove(web));

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg" hideClose>
        {/* TITULO DEL MODAL */}
        <DialogHeader>
          <DialogTitle>Texto promocional {WEB_LABELS[web]}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* INPUT DE TEXTO */}
          <Input
            value={promoText}
            onChange={(e) => setPromoText(e.target.value)} //TEXTO EN TIEMPO REAL
            placeholder="TEXTO PROMOCIONAL"
          />

          {/* SELECTORES DE COLOR — LOS MISMOS DEL EDITOR DE SITIO */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-sm">Fondo</Label>
              <ColorField
                value={bgColor}
                onChange={(val) => setBgColor(toStoredColor(val))} //ACTUALIZA COLOR DE FONDO
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm">Texto</Label>
              <ColorField
                value={textColor}
                onChange={(val) => setTextColor(toStoredColor(val))} //ACTUALIZA COLOR DE TEXTO
              />
            </div>
          </div>

          {/* PREVIEW EN VIVO — USA LOS ESTADOS PARA MOSTRAR COMO QUEDARA */}
          <div
            className="w-full py-3 text-center rounded text-sm font-medium"
            style={{ backgroundColor: bgColor, color: textColor }}
          >
            {promoText}
          </div>

          {/* BOTONES DE ACCION */}
          <div className="flex justify-end gap-2 pt-2">
            {/* QUITAR — BORRA LA FRANJA SOLO DE LA WEB ELEGIDA */}
            <Button
              variant="ghost"
              onClick={handleRemove}
              disabled={isSaving}
              className="mr-auto text-destructive hover:text-destructive"
            >
              Quitar franja {WEB_LABELS[web]}
            </Button>

            {/* CANCELAR — CIERRA EL MODAL SIN GUARDAR */}
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>

            {/* GUARDAR — LLAMA handleSave Y SE DESACTIVA MIENTRAS PROCESA */}
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-60"
            >
              {isSaving
                ? "Guardando..."
                : `Guardar${selectedCount > 0 ? ` (${selectedCount})` : ""}`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PromotionalTextModal;
