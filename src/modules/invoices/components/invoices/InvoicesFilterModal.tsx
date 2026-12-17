import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ActiveInvoiceFilters } from "@/modules/invoices/hooks/useInvoices";
import type { InvoiceType } from "@/modules/invoices/types/Invoices.types";
import { DialogTrigger } from "@radix-ui/react-dialog";
import { ListFilter } from "lucide-react";
import { useEffect, useState } from "react";
import { DateRangeFilter, DateRangeValue } from "@/shared/components/date-range";
import { MultiSelect } from "@/shared/components/MultiSelect";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";

interface InvoicesFilterModalProps {
  activeFilters?: ActiveInvoiceFilters | null;
  onApply?: (filters: ActiveInvoiceFilters) => void;
  onClear?: () => void;
  invoiceTypes?: InvoiceType[];
  hasActiveFilters?: boolean;
}

interface ModalFilters {
  declared: string;
  types: string[];
  min_mount: string;
  max_mount: string;
  start_date: string;
  end_date: string;
}

const defaultModalFilters: ModalFilters = {
  declared: "all",
  types: [],
  min_mount: "",
  max_mount: "",
  start_date: "",
  end_date: "",
};

const toModalFilters = (filters: ActiveInvoiceFilters): ModalFilters => ({
  declared:
    filters.declared === true ? "true" : filters.declared === false ? "false" : "all",
  types: (filters.types ?? []).map(String),
  min_mount: filters.min_mount != null ? String(filters.min_mount) : "",
  max_mount: filters.max_mount != null ? String(filters.max_mount) : "",
  start_date: filters.start_date ?? "",
  end_date: filters.end_date ?? "",
});

const toActiveFilters = (modal: ModalFilters): ActiveInvoiceFilters => ({
  declared: modal.declared === "all" ? null : modal.declared === "true",
  types: modal.types.length > 0 ? modal.types.map(Number) : null,
  min_mount: modal.min_mount !== "" ? Number(modal.min_mount) : null,
  max_mount: modal.max_mount !== "" ? Number(modal.max_mount) : null,
  start_date: modal.start_date || null,
  end_date: modal.end_date || null,
});

const InvoicesFilterModal = ({ activeFilters, onApply, onClear, invoiceTypes = [], hasActiveFilters }: InvoicesFilterModalProps) => {
  const [open, setOpen] = useState(false);
  const [localFilters, setLocalFilters] = useState<ModalFilters>(defaultModalFilters);

  useEffect(() => {
    if (!open) return;
    setLocalFilters(toModalFilters(activeFilters ?? {}));
  }, [open]);

  const handleDateChange = ({ startDate, endDate }: DateRangeValue) => {
    setLocalFilters((prev) => ({
      ...prev,
      start_date: startDate ?? "",
      end_date: endDate ?? "",
    }));
  };

  const handleChange = (field: Exclude<keyof ModalFilters, "types">, value: string) => {
    setLocalFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleApply = () => {
    onApply?.(toActiveFilters(localFilters));
    setOpen(false);
  };

  const handleClear = () => {
    setLocalFilters(defaultModalFilters);
    onClear?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <TooltipIconButton
          variant={hasActiveFilters ? "default" : "outline"}
          icon={<ListFilter className="w-4 h-4" />}
          label="Filtrar"
        />
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Filtrar comprobantes</DialogTitle>
        </DialogHeader>

        {/* Tope de altura + scroll interno: los filtros crecen (tipos de
            comprobante) y sin esto el modal se estira hasta dejar el footer
            fuera de la pantalla. El max-h va en un contenedor propio, no en
            el ScrollArea ni en el DialogContent. El pr-4 aparta el contenido
            de la barra de scroll, que si no roza el borde derecho de inputs
            y selects. */}
        <div className="max-h-[50vh]">
          <ScrollArea className="h-full">
            <div className="space-y-4 py-4 pl-1 pr-4">
              <div className="grid gap-2">
                <Label htmlFor="declared">Declarado</Label>
                <Select
                  value={localFilters.declared}
                  onValueChange={(v) => handleChange("declared", v)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Seleccionar estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="true">Declarado</SelectItem>
                    <SelectItem value="false">No declarado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label>Tipo de comprobante</Label>
                <MultiSelect
                  options={invoiceTypes.filter((t) => t.isActive).map((t) => ({
                    label: t.name,
                    value: String(t.id),
                  }))}
                  value={localFilters.types}
                  onChange={(types) => setLocalFilters((prev) => ({ ...prev, types }))}
                  placeholder="Todos los tipos"
                  showClear
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="min_mount">Monto mínimo</Label>
                  <Input
                    id="min_mount"
                    type="number"
                    placeholder="0.00"
                    value={localFilters.min_mount}
                    onChange={(e) => handleChange("min_mount", e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="max_mount">Monto máximo</Label>
                  <Input
                    id="max_mount"
                    type="number"
                    placeholder="9999.99"
                    value={localFilters.max_mount}
                    onChange={(e) => handleChange("max_mount", e.target.value)}
                  />
                </div>
              </div>

              <DateRangeFilter
                startDate={localFilters.start_date || null}
                endDate={localFilters.end_date || null}
                onChange={handleDateChange}
                startLabel="Fecha inicio"
                endLabel="Fecha fin"
              />
            </div>
          </ScrollArea>
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={handleClear}>
            Limpiar
          </Button>
          <Button onClick={handleApply}>Aplicar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InvoicesFilterModal;
