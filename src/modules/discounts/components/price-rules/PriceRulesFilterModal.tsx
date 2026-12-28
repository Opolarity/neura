import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useActivePriceLists } from "@/modules/price-list/hooks/usePriceList";
import {
  CONSIGNMENT_SCOPE,
  DEFAULT_PRICE_RULE_SELECTION,
  type PriceRuleSelection,
} from "../../types/priceRule.types";

// El Select maneja strings; el filtro real es null (sin filtrar).
const ALL = "all";

interface PriceRulesFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (selection: PriceRuleSelection) => void;
  filters: PriceRuleSelection;
}

export const PriceRulesFilterModal = ({
  isOpen,
  onClose,
  onApply,
  filters,
}: PriceRulesFilterModalProps) => {
  const { priceLists } = useActivePriceLists();
  const { scope, rule_type, is_active } = filters;
  // Borrador: solo se confirma al pulsar "Aplicar".
  const [draft, setDraft] = useState<PriceRuleSelection>({
    scope,
    rule_type,
    is_active,
  });

  useEffect(() => {
    if (isOpen) setDraft({ scope, rule_type, is_active });
  }, [isOpen, scope, rule_type, is_active]);

  const handleChange = (key: keyof PriceRuleSelection, value: string) =>
    setDraft((prev) => ({ ...prev, [key]: value === ALL ? null : value }));

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Filtrar reglas de precios</DialogTitle>
        </DialogHeader>

        <div className="max-h-[50vh]">
          <ScrollArea className="h-full">
            <div className="space-y-4 py-4 pl-1 pr-4">
              <div className="space-y-2">
                <Label htmlFor="price-rules-scope">Lista de precios</Label>
                <Select
                  value={draft.scope ?? ALL}
                  onValueChange={(value) => handleChange("scope", value)}
                >
                  <SelectTrigger id="price-rules-scope">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>Todas las listas</SelectItem>
                    {priceLists.map((pl) => (
                      <SelectItem key={pl.id} value={pl.id.toString()}>
                        {pl.name}
                      </SelectItem>
                    ))}
                    <SelectItem value={CONSIGNMENT_SCOPE}>
                      Franquiciados
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price-rules-type">Tipo</Label>
                <Select
                  value={draft.rule_type ?? ALL}
                  onValueChange={(value) => handleChange("rule_type", value)}
                >
                  <SelectTrigger id="price-rules-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>Todos los tipos</SelectItem>
                    <SelectItem value="automatic">Automática</SelectItem>
                    <SelectItem value="coupon">Cupón</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price-rules-status">Estado</Label>
                <Select
                  value={draft.is_active ?? ALL}
                  onValueChange={(value) => handleChange("is_active", value)}
                >
                  <SelectTrigger id="price-rules-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>Todos</SelectItem>
                    <SelectItem value="true">Activas</SelectItem>
                    <SelectItem value="false">Inactivas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </ScrollArea>
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setDraft(DEFAULT_PRICE_RULE_SELECTION)}
          >
            Limpiar
          </Button>
          <Button onClick={() => onApply(draft)}>Aplicar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
