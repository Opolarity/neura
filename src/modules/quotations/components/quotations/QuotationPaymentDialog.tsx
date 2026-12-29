import { useEffect, useMemo, useState } from "react";
import { FileText, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Textarea } from "@/components/ui/textarea";
import { PaymentMethodOption } from "@/modules/suppliers/hooks/useSupplierPayments";
import { SupplierPaymentRow } from "@/modules/suppliers/types/supplierPayments.types";
import { formatCurrency } from "@/shared/utils/currency";

export interface QuotationPaymentInput {
  /** Solo las líneas con importe: lo que quedó en 0 no se paga. */
  payments: { serviceId: number; amount: number }[];
  paymentMethodId: number;
  businessAccountId: number;
  description: string | null;
  voucher: File | null;
}

interface QuotationPaymentDialogProps {
  /** Las líneas a pagar, todas con saldo. Vacío = cerrado. */
  rows: SupplierPaymentRow[];
  paymentMethods: PaymentMethodOption[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (input: QuotationPaymentInput) => void;
}

/**
 * Pagar las líneas de una cotización, una o varias a la vez: un solo método y un
 * solo comprobante, con su importe cada una. Arrancan en lo pendiente porque lo
 * normal es saldar; quien paga una parte lo baja. El saldo lo valida el SP.
 */
export const QuotationPaymentDialog = ({
  rows,
  paymentMethods,
  saving,
  onClose,
  onSubmit,
}: QuotationPaymentDialogProps) => {
  const [amounts, setAmounts] = useState<Record<number, string>>({});
  const [methodId, setMethodId] = useState("");
  const [description, setDescription] = useState("");
  const [voucher, setVoucher] = useState<File | null>(null);

  useEffect(() => {
    if (rows.length === 0) return;
    setAmounts(Object.fromEntries(rows.map((row) => [row.serviceId, row.balance.toFixed(2)])));
    setMethodId("");
    setDescription("");
    setVoucher(null);
  }, [rows]);

  const lines = rows.map((row) => {
    const amount = Number(amounts[row.serviceId] || 0);
    const error =
      !Number.isFinite(amount) || amount < 0
        ? "Escribe un importe válido."
        : amount > row.balance + 0.01
          ? `Es más de lo que se debe: ${formatCurrency(row.balance)}.`
          : null;
    return { row, amount, error };
  });
  const total = lines.reduce((sum, line) => sum + (line.error ? 0 : line.amount), 0);

  const method = useMemo(
    () => paymentMethods.find((m) => String(m.id) === methodId) ?? null,
    [paymentMethods, methodId],
  );
  // La cuenta sale del método: sin ella no se puede registrar el movimiento. La
  // cuenta 0 es «No especificado», que el backend tampoco acepta.
  const missingAccount = method !== null && !method.businessAccountId;

  const canSave =
    total > 0 && lines.every((line) => !line.error) && method !== null && !missingAccount && !saving;

  const handleSubmit = () => {
    if (!canSave || !method?.businessAccountId) return;
    onSubmit({
      payments: lines
        .filter((line) => line.amount > 0)
        .map((line) => ({ serviceId: line.row.serviceId, amount: line.amount })),
      paymentMethodId: method.id,
      businessAccountId: method.businessAccountId,
      description: description.trim() || null,
      voucher,
    });
  };

  return (
    <Dialog open={rows.length > 0} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar pago</DialogTitle>
          <DialogDescription>{rows[0]?.supplierName}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="rounded-lg border">
            <div className="max-h-64 divide-y overflow-y-auto">
              {lines.map(({ row, error }) => (
                <div key={row.serviceId} className="px-3 py-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Label htmlFor={`pago-${row.serviceId}`} className="break-words">
                        {row.serviceDescription || `Línea ${row.serviceCode}`}
                      </Label>
                      <p className="text-muted-foreground text-xs">
                        Pendiente {formatCurrency(row.balance)}
                      </p>
                    </div>
                    <Input
                      id={`pago-${row.serviceId}`}
                      type="number"
                      step="0.01"
                      min="0"
                      value={amounts[row.serviceId] ?? ""}
                      onChange={(e) =>
                        setAmounts((prev) => ({ ...prev, [row.serviceId]: e.target.value }))
                      }
                      className="w-28 shrink-0 text-right"
                    />
                  </div>
                  {error && <p className="text-destructive mt-1 text-xs">{error}</p>}
                </div>
              ))}
            </div>
            <div className="bg-muted/40 flex items-center justify-between rounded-b-lg border-t px-3 py-2">
              <span className="text-muted-foreground text-sm">Total a pagar</span>
              <span className="text-lg font-bold tabular-nums">{formatCurrency(total)}</span>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pago-metodo" required>
              Método de pago
            </Label>
            <Select value={methodId} onValueChange={setMethodId}>
              <SelectTrigger id="pago-metodo" aria-required>
                <SelectValue placeholder="Elegir método" />
              </SelectTrigger>
              <SelectContent>
                {paymentMethods.map((option) => (
                  <SelectItem key={option.id} value={String(option.id)}>
                    {option.name}
                    {option.businessAccountName ? ` · ${option.businessAccountName}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {missingAccount && (
              <p className="text-destructive text-xs">
                Este método no tiene cuenta asociada, así que no puede registrar el movimiento.
                Asígnale una en Métodos de pago.
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pago-descripcion">Descripción (opcional)</Label>
            <Textarea
              id="pago-descripcion"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Se guarda en el movimiento"
            />
          </div>

          <div className="grid gap-2">
            <Label>Comprobante (opcional)</Label>
            {voucher ? (
              <div className="flex items-center gap-2 rounded-md border px-3 py-2">
                <FileText className="text-muted-foreground h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate text-sm">{voucher.name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 shrink-0"
                  onClick={() => setVoucher(null)}
                  aria-label="Quitar el comprobante"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <label className="inline-flex">
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    event.target.value = "";
                    setVoucher(file);
                  }}
                />
                <span className="border-input inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm">
                  <Upload className="h-4 w-4" />
                  Adjuntar comprobante
                </span>
              </label>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={!canSave}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Registrar pago
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
