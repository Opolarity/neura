import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/shared/hooks/use-toast";
import { formatCurrency } from "@/shared/utils/currency";
import { returnsService } from "../services/Returns.service";
import {
    PaymentDirection,
    PaymentMethodOption,
    ReturnPayment,
    ReturnPaymentPayload,
    SavedReturnPayment,
} from "../types/Returns.types";

const createEmptyPayment = (): ReturnPayment => ({
    id: crypto.randomUUID(),
    paymentMethodId: "",
    amount: "",
    businessAccountId: "",
});

const round2 = (value: number) => Math.round(value * 100) / 100;

const sumAmounts = (entries: ReturnPayment[]) =>
    round2(entries.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0));

// El metodo sin cuenta fija (EFECTIVO) obliga a elegir la caja, igual que en los
// pagos de una orden (useCreateSale). Un 0 cuenta como "sin cuenta".
export const paymentMethodNeedsAccount = (
    paymentMethodId: string,
    paymentMethods: PaymentMethodOption[],
) => {
    const method = paymentMethods.find((pm) => pm.id.toString() === paymentMethodId);
    return !!method && !method.business_account_id;
};

/** Una devolución parcial de un pedido sin entregar solo lo reduce: no mueve caja. */
export const returnMovesMoney = (returnTypeCode: string, orderSituationCode: string) =>
    returnTypeCode !== "DVP" || !orderSituationCode.includes("VIR");

interface UseReturnPaymentsParams {
    /** Positivo: el cliente paga la diferencia. Negativo: se le devuelve dinero. */
    netDifference: number;
    /** false cuando este retorno no mueve dinero. */
    enabled: boolean;
    savedPayments: SavedReturnPayment[];
    paymentMethods: PaymentMethodOption[];
}

/**
 * Cobros, reembolsos y vuelto de un cambio/retorno. Lo comparten crear y editar.
 *
 * Todo se calcula sobre lo PENDIENTE (la diferencia menos lo ya guardado), así
 * que al editar solo se registra lo que falta. El vuelto es un pago más en sentido
 * contrario: si el cliente debe 20 y entrega 50 salen 30; si se le deben 69 y se le
 * entregan 80, entran 11.
 */
export const useReturnPayments = ({
    netDifference,
    enabled,
    savedPayments,
    paymentMethods,
}: UseReturnPaymentsParams) => {
    const [payments, setPayments] = useState<ReturnPayment[]>([]);
    const [currentPayment, setCurrentPayment] = useState<ReturnPayment>(createEmptyPayment);
    const [changeEntries, setChangeEntries] = useState<ReturnPayment[]>([]);
    const [currentChange, setCurrentChange] = useState<ReturnPayment>(createEmptyPayment);

    const savedTotal = round2(savedPayments.reduce((sum, p) => sum + p.amount, 0));
    const pending = enabled ? round2(netDifference - savedTotal) : 0;
    const direction: PaymentDirection = pending > 0 ? "collect" : pending < 0 ? "refund" : "none";
    const pendingAmount = Math.abs(pending);

    const enteredTotal = sumAmounts(payments);
    const remaining = Math.max(0, round2(pendingAmount - enteredTotal));
    const changeDue =
        direction === "none" ? 0 : Math.max(0, round2(enteredTotal - pendingAmount));
    const changeGiven = sumAmounts(changeEntries);
    const changeRemaining = Math.max(0, round2(changeDue - changeGiven));

    // El signo se decide al guardar. Si al cambiar los productos la diferencia
    // pasa de cobro a reembolso (o deja de haberla), lo agregado ya no vale.
    const previousDirection = useRef(direction);
    useEffect(() => {
        if (previousDirection.current === direction) return;
        previousDirection.current = direction;
        if (payments.length === 0 && changeEntries.length === 0) return;
        setPayments([]);
        setChangeEntries([]);
        toast({
            title: "Se quitaron los pagos sin guardar",
            description:
                direction === "none"
                    ? "Ya no hay dinero pendiente."
                    : "La diferencia cambió entre cobro y reembolso: vuelva a registrarlos.",
            variant: "destructive",
        });
    }, [direction, payments.length, changeEntries.length]);

    const getDraftError = useCallback(
        (draft: ReturnPayment) => {
            if (!draft.paymentMethodId || !draft.amount) return "Seleccione un método de pago y monto";
            if (
                paymentMethodNeedsAccount(draft.paymentMethodId, paymentMethods) &&
                !draft.businessAccountId
            ) {
                return "Seleccione una cuenta para este método de pago";
            }
            if (!(round2(parseFloat(draft.amount)) > 0)) return "El monto debe ser mayor a cero";
            return null;
        },
        [paymentMethods],
    );

    const addPayment = () => {
        const error = getDraftError(currentPayment);
        if (error) {
            toast({ title: error, variant: "destructive" });
            return;
        }
        const amount = round2(parseFloat(currentPayment.amount));
        setPayments((prev) => [...prev, { ...currentPayment, amount: amount.toFixed(2) }]);
        setCurrentPayment(createEmptyPayment());
    };

    const addChange = () => {
        const amount = round2(parseFloat(currentChange.amount));
        const error =
            getDraftError(currentChange) ??
            (amount > changeRemaining
                ? `El vuelto pendiente es de ${formatCurrency(changeRemaining)}`
                : null);
        if (error) {
            toast({ title: error, variant: "destructive" });
            return;
        }
        setChangeEntries((prev) => [...prev, { ...currentChange, amount: amount.toFixed(2) }]);
        setCurrentChange(createEmptyPayment());
    };

    const removePayment = (id: string) => setPayments((prev) => prev.filter((p) => p.id !== id));
    const removeChange = (id: string) => setChangeEntries((prev) => prev.filter((p) => p.id !== id));

    const selectVoucher = (file: File) => {
        const reader = new FileReader();
        reader.onloadend = () =>
            setCurrentPayment((prev) => ({
                ...prev,
                voucherFile: file,
                voucherPreview: reader.result as string,
            }));
        reader.readAsDataURL(file);
    };

    const removeVoucher = () =>
        setCurrentPayment((prev) => ({ ...prev, voucherFile: undefined, voucherPreview: undefined }));

    /** Motivo por el que no se puede guardar, o null. Dejar saldo pendiente sí se permite. */
    const getPaymentsError = () => {
        if (direction === "none") return null;
        if (currentPayment.amount) {
            return "Hay un pago sin agregar: pulse Agregar o borre el monto";
        }
        if (changeGiven > changeDue) {
            return `El vuelto registrado supera el que corresponde (${formatCurrency(changeDue)})`;
        }
        if (changeRemaining > 0) {
            return currentChange.amount
                ? "Hay un vuelto sin agregar: pulse Agregar vuelto"
                : `Falta registrar ${formatCurrency(changeRemaining)} de vuelto`;
        }
        return null;
    };

    /** Solo lo nuevo: los pagos ya guardados no se reenvían. Sube los comprobantes. */
    const buildPaymentsPayload = async (): Promise<ReturnPaymentPayload[]> => {
        if (direction === "none") return [];

        const toPayload = async (p: ReturnPayment, sign: 1 | -1): Promise<ReturnPaymentPayload> => {
            const paymentMethodId = parseInt(p.paymentMethodId);
            // La cuenta que eligio el usuario manda; si el metodo trae una fija
            // (YAPE, TRANSFERENCIA) se manda esa. Con null la resuelve el SP.
            const businessAccountId = paymentMethodNeedsAccount(p.paymentMethodId, paymentMethods)
                ? parseInt(p.businessAccountId || "")
                : paymentMethods.find((pm) => pm.id === paymentMethodId)?.business_account_id;
            return {
                payment_method_id: paymentMethodId,
                amount: parseFloat(p.amount) * sign,
                business_account_id: businessAccountId || null,
                voucher_url: p.voucherFile ? await returnsService.uploadReturnVoucher(p.voucherFile) : null,
            };
        };

        const sign = direction === "refund" ? -1 : 1;
        return Promise.all([
            ...payments.map((p) => toPayload(p, sign)),
            ...changeEntries.map((p) => toPayload(p, sign === 1 ? -1 : 1)),
        ]);
    };

    /** Aviso de lo que queda sin registrar, para el mensaje de guardado. */
    const remainingNotice =
        remaining > 0
            ? `Queda pendiente ${direction === "refund" ? "devolver" : "cobrar"} ${formatCurrency(remaining)}. Puede registrarlo desde Editar.`
            : undefined;

    return {
        savedPayments,
        savedTotal,
        direction,
        pendingAmount,
        remaining,
        payments,
        currentPayment,
        setCurrentPayment,
        addPayment,
        removePayment,
        selectVoucher,
        removeVoucher,
        changeDue,
        changeRemaining,
        changeEntries,
        currentChange,
        setCurrentChange,
        addChange,
        removeChange,
        getPaymentsError,
        buildPaymentsPayload,
        remainingNotice,
    };
};

export type ReturnPaymentsState = ReturnType<typeof useReturnPayments>;
