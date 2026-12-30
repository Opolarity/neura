import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MultiSelect } from "@/shared/components/MultiSelect";
import {
  EMPTY_TEMPLATE_FILTERS,
  SYSTEM_CREATOR,
  type ChatbotTagApi,
  type ChatbotTemplateFilters,
  type ChatbotTemplateUser,
} from "../../types/chatbotTemplates.types";

/** Valor del Select para "todas": Radix no admite un SelectItem con value "". */
const ALL = "__all__";

interface Props {
  tags: ChatbotTagApi[];
  /** Plantillas sin etiqueta principal: si hay, se ofrece filtrarlas. */
  withoutTopic: number;
  /** Quienes crearon alguna plantilla; «Sistema» se agrega aparte. */
  creators: ChatbotTemplateUser[];
  filters: ChatbotTemplateFilters;
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: ChatbotTemplateFilters) => void;
}

const toOptions = (users: ChatbotTemplateUser[]) => users.map((u) => ({ value: u.id, label: u.name }));

/** El pop-up de filtros de Plantillas, igual que el de las demás tablas: se aplica con «Aplicar». */
const ChatbotTemplatesFilterModal = ({
  tags,
  withoutTopic,
  creators,
  filters,
  isOpen,
  onClose,
  onApply,
}: Props) => {
  const [draft, setDraft] = useState<ChatbotTemplateFilters>(filters);

  useEffect(() => {
    if (isOpen) setDraft(filters);
  }, [isOpen, filters]);

  const set = (values: Partial<ChatbotTemplateFilters>) => setDraft((prev) => ({ ...prev, ...values }));

  const principales = tags.filter((g) => g.is_jev);
  const otras = tags.filter((g) => !g.is_jev);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Filtrar plantillas</DialogTitle>
        </DialogHeader>

        <div className="max-h-[50vh]">
          <ScrollArea className="h-full">
            <div className="space-y-4 py-4 pl-1 pr-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Etiqueta</Label>
                <Select value={draft.tag || ALL} onValueChange={(v) => set({ tag: v === ALL ? "" : v })}>
                  <SelectTrigger aria-label="Filtrar por etiqueta">
                    <SelectValue placeholder="Todas las etiquetas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>Todas las etiquetas</SelectItem>
                    {principales.length > 0 && (
                      <SelectGroup>
                        <SelectLabel>Principales</SelectLabel>
                        {principales.map((g) => (
                          <SelectItem key={g.id} value={String(g.id)}>
                            {g.name} ({g.templates_count})
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                    {otras.length > 0 && (
                      <SelectGroup>
                        <SelectLabel>Otras</SelectLabel>
                        {otras.map((g) => (
                          <SelectItem key={g.id} value={String(g.id)}>
                            {g.name} ({g.templates_count})
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                    {withoutTopic ? (
                      <SelectItem value="none">Sin etiqueta principal ({withoutTopic})</SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Creado por</Label>
                <MultiSelect
                  options={[...toOptions(creators), { value: SYSTEM_CREATOR, label: "Sistema" }]}
                  value={draft.createdBy}
                  onChange={(createdBy) => set({ createdBy })}
                  placeholder="Todos"
                />
              </div>
            </div>
          </ScrollArea>
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={() => setDraft(EMPTY_TEMPLATE_FILTERS)}>
            Limpiar
          </Button>
          <Button onClick={() => onApply(draft)}>Aplicar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ChatbotTemplatesFilterModal;
