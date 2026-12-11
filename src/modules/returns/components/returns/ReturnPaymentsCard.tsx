import { useRef, useState } from "react";
import { CreditCard, Paperclip, Plus, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VoucherPreviewModal } from "@/modules/sales/components/sales/VoucherPreviewModal";
import { formatCurrency } from "@/shared/utils/currency";
import {
  paymentMethodNeedsAccount,
  ReturnPaymentsState,
} from "../../hooks/useReturnPayments";
import {
  BusinessAccountOption,
  PaymentMethodOption,
  ReturnPayment,
} from "../../types/Returns.types";

interface PaymentRowProps {
  methodName: string;
  accountName?: string;
  /** Con signo: positivo si entra dinero, negativo si sale. */
  amount: number;
  voucherSrc?: string;
  onViewVoucher: (src: string) => void;
  /** Sin onRemove la fila es de solo lectura. */
  onRemove?: () => void;
}

const PaymentRow = ({
  methodName,
  accountName,
  amount,
  voucherSrc,
  onViewVoucher,
  onRemove,
}: PaymentRowProps) => (
  <div className="flex items-center justify-between gap-2 p-2 bg-muted/50 rounded-md">
    <div className="flex flex-wrap items-center gap-x-2 min-w-0">
      <CreditCard className="w-4 h-4 text-muted-foreground shrink-0" />
      <span className="text-sm">{methodName}</span>
      {accountName && (
        <span className="text-sm text-muted-foreground">{accountName}</span>
      )}
    </div>
    <div className="flex items-center gap-1 shrink-0">
      <span
        className={`text-sm font-medium ${amount < 0 ? "text-destructive" : "text-success"}`}
      >
        {formatCurrency(amount)}
      </span>
      {voucherSrc && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={() => onViewVoucher(voucherSrc)}
          title="Ver comprobante"
        >
          <Paperclip className="w-3 h-3" />
        </Button>
      )}
      {onRemove && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={onRemove}
          title="Quitar"
        >
          <Trash2 className="w-3 h-3 text-destructive" />
        </Button>
      )}
    </div>
  </div>
);

interface PaymentFieldsProps {
  value: ReturnPayment;
  onChange: (changes: Partial<ReturnPayment>) => void;
  amountPlaceholder: string;
  accountPlaceholder: string;
  paymentMethods: PaymentMethodOption[];
  businessAccounts: BusinessAccountOption[];
}

const PaymentFields = ({
  value,
  onChange,
  amountPlaceholder,
  accountPlaceholder,
  paymentMethods,
  businessAccounts,
}: PaymentFieldsProps) => (
  <>
    <Select
      value={value.paymentMethodId}
      onValueChange={(v) => onChange({ paymentMethodId: v })}
    >
      <SelectTrigger>
        <SelectValue placeholder="Seleccione método" />
      </SelectTrigger>
      <SelectContent>
        {paymentMethods.map((pm) => (
          <SelectItem key={pm.id} value={pm.id.toString()}>
            {pm.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
    {/* Solo si el método no trae una cuenta fija (EFECTIVO) */}
    {paymentMethodNeedsAccount(value.paymentMethodId, paymentMethods) && (
      <Select
        value={value.businessAccountId || ""}
        onValueChange={(v) => onChange({ businessAccountId: v })}
      >
        <SelectTrigger>
          <SelectValue placeholder={accountPlaceholder} />
        </SelectTrigger>
        <SelectContent>
          {businessAccounts.map((ba) => (
            <SelectItem key={ba.id} value={ba.id.toString()}>
              {ba.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )}
    <Input
      type="number"
      step="0.01"
      min="0"
      value={value.amount}
      onChange={(e) => onChange({ amount: e.target.value })}
      placeholder={amountPlaceholder}
      onFocus={(e) => e.target.select()}
    />
  </>
);

interface ReturnPaymentsCardProps {
  state: ReturnPaymentsState;
  paymentMethods: PaymentMethodOption[];
  businessAccounts: BusinessAccountOption[];
}

export const ReturnPaymentsCard = ({
  state,
  paymentMethods,
  businessAccounts,
}: ReturnPaymentsCardProps) => {
  const voucherInputRef = useRef<HTMLInputElement>(null);
  const [voucherSrc, setVoucherSrc] = useState<string | null>(null);

  const {
    savedPayments,
    savedTotal,
    direction,
    pendingAmount,
    remaining,
    payments,
    currentPayment,
    setCurrentPayment,
    changeDue,
    changeRemaining,
    changeEntries,
    currentChange,
    setCurrentChange,
  } = state;

  const isRefund = direction === "refund";
  const options = { paymentMethods, businessAccounts };

  const describe = (p: { paymentMethodId: string; businessAccountId?: string }) => ({
    methodName:
      paymentMethods.find((pm) => pm.id.toString() === p.paymentMethodId)?.name || "Método",
    accountName: businessAccounts.find((ba) => ba.id.toString() === p.businessAccountId)?.name,
    onViewVoucher: setVoucherSrc,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pagos</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {savedPayments.length > 0 && (
          <div className="space-y-2">
            <Label className="text-sm font-medium">Ya registrados</Label>
            {savedPayments.map((p) => (
              <PaymentRow
                key={p.id}
                {...describe(p)}
                amount={p.amount}
                voucherSrc={p.voucherUrl}
              />
            ))}
            {savedPayments.length > 1 && (
              <p className="text-sm text-right text-muted-foreground">
                Total registrado: {formatCurrency(savedTotal)}
              </p>
            )}
          </div>
        )}

        {direction === "none" ? (
          <p className="text-sm text-muted-foreground">No hay dinero pendiente.</p>
        ) : (
          <>
            <div>
              <p className="text-sm text-muted-foreground">
                {isRefund ? "Devolver al cliente" : "El cliente debe pagar"}
              </p>
              <p
                className={`text-2xl font-bold ${isRefund ? "text-destructive" : "text-success"}`}
              >
                {formatCurrency(pendingAmount)}
              </p>
            </div>

            {payments.map((p) => (
              <PaymentRow
                key={p.id}
                {...describe(p)}
                amount={parseFloat(p.amount) * (isRefund ? -1 : 1)}
                voucherSrc={p.voucherPreview}
                onRemove={() => state.removePayment(p.id)}
              />
            ))}

            {/* Con todo cubierto solo se vuelve a mostrar si se quita un pago */}
            {remaining > 0 && (
              <div className="space-y-2 p-3 border rounded-md bg-muted/30">
                <Label className="text-sm font-medium">
                  {isRefund ? "Dinero que se entrega" : "Dinero que se recibe"}
                </Label>
                <PaymentFields
                  value={currentPayment}
                  onChange={(changes) => setCurrentPayment((prev) => ({ ...prev, ...changes }))}
                  amountPlaceholder={`Falta ${formatCurrency(remaining)}`}
                  accountPlaceholder={isRefund ? "Cuenta de la que sale" : "Cuenta a la que entra"}
                  {...options}
                />
                {currentPayment.voucherPreview && (
                  <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-md">
                    <img
                      src={currentPayment.voucherPreview}
                      alt="Comprobante"
                      className="h-10 w-10 object-cover rounded"
                    />
                    <span className="text-xs text-muted-foreground flex-1 truncate">
                      {currentPayment.voucherFile?.name}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={state.removeVoucher}
                      title="Quitar comprobante"
                    >
                      <X className="w-3 h-3 text-destructive" />
                    </Button>
                  </div>
                )}
                <input
                  type="file"
                  ref={voucherInputRef}
                  className="hidden"
                  accept="image/*,.pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) state.selectVoucher(file);
                    e.target.value = "";
                  }}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => voucherInputRef.current?.click()}
                  >
                    <Upload className="w-4 h-4" />
                    {currentPayment.voucherPreview ? "Cambiar" : "Comprobante"}
                  </Button>
                  <Button type="button" variant="secondary" size="sm" onClick={state.addPayment}>
                    <Plus className="w-4 h-4" />
                    Agregar
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  {isRefund
                    ? "Anote lo que le entrega al cliente; si es más, se calcula el vuelto."
                    : "Anote lo que entrega el cliente; si es más, se calcula el vuelto."}
                </p>
              </div>
            )}

            {(changeDue > 0 || changeEntries.length > 0) && (
              <div className="space-y-2 p-3 border border-primary/20 rounded-md bg-primary/10">
                <p className="text-sm font-medium">
                  {isRefund ? "Vuelto que da el cliente" : "Vuelto para el cliente"}
                </p>
                <p className="text-2xl font-bold">{formatCurrency(changeDue)}</p>
                {changeEntries.map((p) => (
                  <PaymentRow
                    key={p.id}
                    {...describe(p)}
                    amount={parseFloat(p.amount) * (isRefund ? 1 : -1)}
                    onRemove={() => state.removeChange(p.id)}
                  />
                ))}
                {changeRemaining > 0 && (
                  <>
                    <PaymentFields
                      value={currentChange}
                      onChange={(changes) => setCurrentChange((prev) => ({ ...prev, ...changes }))}
                      amountPlaceholder={`Falta ${formatCurrency(changeRemaining)}`}
                      accountPlaceholder={isRefund ? "Cuenta a la que entra" : "Cuenta de la que sale"}
                      {...options}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={state.addChange}
                    >
                      <Plus className="w-4 h-4" />
                      Agregar vuelto
                    </Button>
                  </>
                )}
              </div>
            )}

            {remaining > 0 && (
              <p className="text-sm text-muted-foreground">
                Si guarda ahora, quedan {formatCurrency(remaining)} pendientes de{" "}
                {isRefund ? "devolver" : "cobrar"}.
              </p>
            )}
          </>
        )}
      </CardContent>
      <VoucherPreviewModal
        open={!!voucherSrc}
        onOpenChange={(open) => !open && setVoucherSrc(null)}
        voucherSrc={voucherSrc || ""}
        completed
      />
    </Card>
  );
};
