import { useEffect, useState } from "react";
import { toast } from "@/shared/hooks/use-toast";
import { errorMessageOf } from "@/shared/utils/functionError";
import { getPaymentMethodsIsActiveTrueAndActiveTrue } from "@/shared/services/service";
import { PaymentMethodOption } from "@/modules/suppliers/hooks/useSupplierPayments";
import {
  addSupplierPaymentsBulkApi,
  uploadSupplierPaymentVoucherApi,
} from "@/modules/suppliers/services/supplierPayments.service";
import { SupplierPaymentRow } from "@/modules/suppliers/types/supplierPayments.types";
import type { QuotationPaymentInput } from "../components/quotations/QuotationPaymentDialog";
import { fetchQuotationByIdServices } from "../services/Quotations.service";
import { QuotationServiceApi } from "../types/Quotations.types";

interface QuotationRef {
  id: number;
  code: string | null;
  subject: string;
  supplierId: number;
  supplierName: string;
}

/** Todas las líneas de una vez: no se paga por páginas. */
const ALL_SERVICES = 500;

const toNumber = (value: number | string | null | undefined) => Number(value ?? 0) || 0;

/** Un servicio de la cotización con su deuda → la fila que entiende el diálogo de pago. */
const toPaymentRow = (service: QuotationServiceApi, quotation: QuotationRef): SupplierPaymentRow => {
  const payable = toNumber(service.payable);
  const paid = toNumber(service.paid);
  const balance = toNumber(service.pending);
  return {
    serviceId: service.id,
    serviceCode: service.code ?? "",
    serviceDescription: service.description ?? "",
    quotationId: quotation.id,
    quotationCode: quotation.code ?? "",
    quotationDescription: quotation.subject,
    supplierId: quotation.supplierId,
    supplierName: quotation.supplierName,
    payable,
    paid,
    balance,
    status: paid <= 0 ? "PENDING" : balance > 0 ? "PARTIAL" : "PAID",
  };
};

/**
 * Pagar desde la cotización: las líneas marcadas o, sin marcar nada, todo lo
 * pendiente. Entran todos los pagos o ninguno, y el saldo lo valida el SP
 * (sp_add_supplier_payments_bulk), igual que en «Pagos a proveedores».
 */
export const useQuotationPayment = (quotation: QuotationRef | null, onPaid?: () => void) => {
  const [rows, setRows] = useState<SupplierPaymentRow[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>([]);
  const [opening, setOpening] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getPaymentMethodsIsActiveTrueAndActiveTrue()
      .then((methods) =>
        setPaymentMethods(
          (methods ?? []).map((method) => ({
            id: method.id,
            name: method.name ?? "",
            businessAccountId: method.business_account_id ?? null,
            businessAccountName: method.business_accounts?.name ?? null,
          })),
        ),
      )
      .catch(console.error);
  }, []);

  /** Los saldos se vuelven a pedir: los de pantalla pueden ser viejos. */
  const open = async (lineIds: number[] = []) => {
    if (!quotation) return;
    try {
      setOpening(true);
      const response = await fetchQuotationByIdServices({
        id: quotation.id,
        search: null,
        page: 1,
        size: ALL_SERVICES,
      });
      const pendientes = response.data
        .map((service) => toPaymentRow(service, quotation))
        .filter(
          (row) =>
            row.balance > 0 && (lineIds.length === 0 || lineIds.includes(row.serviceId)),
        );
      if (pendientes.length === 0) {
        toast({ variant: "info",
          title:
            lineIds.length > 0
              ? "Lo marcado no tiene nada pendiente de pago"
              : "No hay nada pendiente de pago",
          description: "Una línea se paga desde que está en proceso o recibida.",
        });
        return;
      }
      setRows(pendientes);
    } catch (error) {
      toast({
        title: "No se pudo consultar lo pendiente",
        description: errorMessageOf(error),
        variant: "destructive",
      });
    } finally {
      setOpening(false);
    }
  };

  const close = () => setRows([]);

  const submit = async ({ payments, voucher, ...payment }: QuotationPaymentInput) => {
    if (!quotation) return;
    setSaving(true);
    try {
      const voucherUrl = voucher
        ? await uploadSupplierPaymentVoucherApi(quotation.id, voucher)
        : null;
      await addSupplierPaymentsBulkApi({
        ...payment,
        payments: payments.map(({ serviceId, amount }) => ({
          supplierQuotationId: quotation.id,
          supplierServiceId: serviceId,
          amount,
        })),
        voucherUrl,
      });
      toast({
        title: payments.length === 1 ? "Pago registrado" : `${payments.length} pagos registrados`,
        variant: "success",
      });
      close();
      onPaid?.();
    } catch (error) {
      toast({
        title: "No se pudo registrar el pago",
        description: errorMessageOf(error),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return { rows, paymentMethods, opening, saving, open, close, submit };
};
