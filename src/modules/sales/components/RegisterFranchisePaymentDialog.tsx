import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Loader2, Paperclip, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/shared/hooks/use-toast";
import { toastError } from "@/shared/utils/toastError";
import {
  getBusinessAccountIsActiveTrue,
  getPaymentMethodsIsActiveTrueAndActiveTrue,
} from "@/shared/services/service";
import type { BusinessAccount, PaymentMethod } from "@/types/index";
import type { FranchiseProductRow } from "../services/FranchiseProducts.service";
import {
  registerFranchisePaymentApi,
  uploadFranchisePaymentVoucher,
} from "../services/FranchisePayment.service";
import { unpaidUnits } from "../utils/franchisePayment";

const MAX_VOUCHERS = 3;

const todayInLima = (): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());

const formatCurrency = (value: number): string => `S/ ${value.toFixed(2)}`;

interface RegisterFranchisePaymentDialogProps {
  /** Líneas marcadas, todas de un mismo franquiciado sin Neura; null = cerrado. */
  rows: FranchiseProductRow[] | null;
  onClose: () => void;
  onRegistered: () => void;
}

export const RegisterFranchisePaymentDialog = ({
  rows,
  onClose,
  onRegistered,
}: RegisterFranchisePaymentDialogProps) => {
  const open = rows !== null;
  const [shownRows, setShownRows] = useState<FranchiseProductRow[]>([]);
  const [units, setUnits] = useState<Record<number, string>>({});
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [accounts, setAccounts] = useState<BusinessAccount[]>([]);
  const [methodId, setMethodId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [paymentDate, setPaymentDate] = useState(todayInLima());
  const [vouchers, setVouchers] = useState<File[]>([]);
  const [requestKey, setRequestKey] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!rows) return;
    setShownRows(rows);
    // Por defecto se paga todo lo pendiente de cada línea.
    setUnits(Object.fromEntries(rows.map((row) => [row.id, String(unpaidUnits(row))])));
    setMethodId("");
    setAccountId("");
    setPaymentDate(todayInLima());
    setVouchers([]);
    setRequestKey(crypto.randomUUID());
    setSaving(false);
    Promise.all([getPaymentMethodsIsActiveTrueAndActiveTrue(), getBusinessAccountIsActiveTrue()])
      .then(([paymentMethods, businessAccounts]) => {
        setMethods(paymentMethods);
        setAccounts(businessAccounts);
      })
      .catch((error) => toastError(error, "No se pudieron cargar los métodos de pago"));
  }, [rows]);

  const lines = useMemo(
    () =>
      shownRows.map((row) => {
        const raw = units[row.id] ?? "";
        const quantity = /^\d+$/.test(raw) ? Number(raw) : NaN;
        const pending = unpaidUnits(row);
        const valid = Number.isInteger(quantity) && quantity >= 0 && quantity <= pending;
        return { row, raw, quantity, pending, valid, subtotal: valid ? quantity * row.productPrice : 0 };
      }),
    [shownRows, units],
  );

  const toPay = lines.filter((line) => line.valid && line.quantity > 0);
  const total = toPay.reduce((sum, line) => sum + line.subtotal, 0);
  const unitsTotal = toPay.reduce((sum, line) => sum + line.quantity, 0);
  const allValid = lines.every((line) => line.valid);
  const canSave =
    !saving &&
    allValid &&
    toPay.length > 0 &&
    total > 0 &&
    methodId !== "" &&
    accountId !== "" &&
    paymentDate !== "" &&
    paymentDate <= todayInLima();

  const franchiseName = shownRows[0]?.franchiseName ?? "";
  const tenantReference = shownRows[0]?.tenantReference ?? "";

  const changeMethod = (value: string) => {
    if (!value) return;
    setMethodId(value);
    // Como en Añadir venta: el método propone su cuenta, que se puede cambiar.
    const linked = methods.find((method) => String(method.id) === value)?.business_account_id;
    if (linked && accounts.some((account) => account.id === linked)) setAccountId(String(linked));
  };

  const addVouchers = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    setVouchers((prev) => [...prev, ...files].slice(0, MAX_VOUCHERS));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSave) return;
    setSaving(true);
    try {
      const voucherUrls = await Promise.all(
        vouchers.map((file, index) =>
          uploadFranchisePaymentVoucher(tenantReference, requestKey, file, index),
        ),
      );
      const result = await registerFranchisePaymentApi({
        items: toPay.map((line) => ({ order_product_id: line.row.id, quantity: line.quantity })),
        paymentMethodId: Number(methodId),
        businessAccountId: Number(accountId),
        paymentDate,
        voucherUrls,
        requestKey,
      });
      toast({
        title: result.already_registered ? "Este pago ya estaba registrado" : "Pago registrado",
        description: result.already_registered
          ? undefined
          : `${result.franchise_name ?? franchiseName}: ${formatCurrency(Number(result.total_amount ?? total))} por ${result.units ?? unitsTotal} unidades.`,
        variant: "success",
      });
      onRegistered();
    } catch (error) {
      toastError(error, "No se pudo registrar el pago");
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !saving && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Registrar pago</DialogTitle>
          <DialogDescription>
            {franchiseName} · {tenantReference}. Las unidades pagadas también quedan como vendidas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="max-h-[40dvh] overflow-y-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Producto</TableHead>
                  <TableHead>Orden</TableHead>
                  <TableHead className="text-right">Por pagar</TableHead>
                  <TableHead className="w-28 text-right">Pagadas</TableHead>
                  <TableHead className="text-right">Precio</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line) => (
                  <TableRow key={line.row.id}>
                    <TableCell className="min-w-[180px]">{line.row.productName}</TableCell>
                    <TableCell>#{line.row.orderId}</TableCell>
                    <TableCell className="text-right tabular-nums">{line.pending}</TableCell>
                    <TableCell className="text-right">
                      <Input
                        aria-label={`Unidades pagadas de ${line.row.productName}`}
                        inputMode="numeric"
                        className="ml-auto h-8 w-20 text-right"
                        value={line.raw}
                        onChange={(event) =>
                          setUnits((prev) => ({
                            ...prev,
                            [line.row.id]: event.target.value.replace(/\D/g, ""),
                          }))
                        }
                        aria-invalid={!line.valid}
                        disabled={saving || line.pending === 0}
                      />
                      {!line.valid && (
                        <p className="mt-1 text-xs text-destructive">Máx. {line.pending}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(line.row.productPrice)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(line.subtotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={3} className="font-semibold">
                    Total
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{unitsTotal}</TableCell>
                  <TableCell />
                  <TableCell className="text-right font-semibold tabular-nums">
                    {formatCurrency(total)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="franchise-payment-method">Método de pago</Label>
              <Select value={methodId} onValueChange={changeMethod} disabled={saving}>
                <SelectTrigger id="franchise-payment-method">
                  <SelectValue placeholder="Seleccionar" />
                </SelectTrigger>
                <SelectContent>
                  {methods.map((method) => (
                    <SelectItem key={method.id} value={String(method.id)}>
                      {method.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="franchise-payment-account">Cuenta</Label>
              <Select
                value={accountId}
                onValueChange={(value) => value && setAccountId(value)}
                disabled={saving}
              >
                <SelectTrigger id="franchise-payment-account">
                  <SelectValue placeholder="Seleccionar" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((account) => (
                    <SelectItem key={account.id} value={String(account.id)}>
                      {account.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="franchise-payment-date">Fecha del pago</Label>
              <Input
                id="franchise-payment-date"
                type="date"
                max={todayInLima()}
                value={paymentDate}
                onChange={(event) => setPaymentDate(event.target.value)}
                disabled={saving}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="franchise-payment-vouchers">Foto del pago (opcional)</Label>
            <div className="flex flex-wrap items-center gap-2">
              {vouchers.map((file, index) => (
                <span
                  key={`${file.name}-${index}`}
                  className="flex max-w-[220px] items-center gap-1 rounded-md border px-2 py-1 text-sm"
                >
                  <span className="truncate">{file.name}</span>
                  <button
                    type="button"
                    aria-label={`Quitar ${file.name}`}
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => setVouchers((prev) => prev.filter((_, i) => i !== index))}
                    disabled={saving}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
              {vouchers.length < MAX_VOUCHERS && (
                <Button type="button" variant="outline" size="sm" asChild disabled={saving}>
                  <label htmlFor="franchise-payment-vouchers" className="cursor-pointer">
                    <Paperclip className="mr-2 h-4 w-4" />
                    Adjuntar
                  </label>
                </Button>
              )}
              <input
                id="franchise-payment-vouchers"
                type="file"
                accept="image/*,application/pdf"
                multiple
                className="sr-only"
                onChange={addVouchers}
                disabled={saving}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!canSave}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Registrar {formatCurrency(total)}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
