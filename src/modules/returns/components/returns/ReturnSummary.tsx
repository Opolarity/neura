import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReturnSettlement } from "../../utils/refund";

interface ReturnSummaryProps {
    isCAM: boolean;
    settlement: ReturnSettlement;
    orderTotal?: number;
    calculateReturnTotal: () => number;
    calculateExchangeTotal: () => number;
    shippingReturn: boolean;
    shippingCost: number;
    formatCurrency: (amount: number) => string;
}

const SummaryRow = ({ label, value, className = "" }: { label: string; value: string; className?: string }) => (
    <div className={`flex items-baseline justify-between gap-4 ${className}`}>
        <span>{label}</span>
        <span className="tabular-nums whitespace-nowrap">{value}</span>
    </div>
);

export const ReturnSummary = ({
    isCAM,
    settlement,
    orderTotal = 0,
    calculateReturnTotal,
    calculateExchangeTotal,
    shippingReturn,
    shippingCost,
    formatCurrency
}: ReturnSummaryProps) => {
    const { net, paid, debt } = settlement;
    const paidRow = paid !== null && (
        <SummaryRow label="Pagado por el cliente" value={formatCurrency(paid)} />
    );
    const debtRow = debt > 0 && (
        <SummaryRow
            label="Saldo que aún debe"
            value={formatCurrency(debt)}
            className="text-muted-foreground"
        />
    );

    if (isCAM) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Resumen de Cambio</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                    <SummaryRow label="Valor de lo devuelto" value={formatCurrency(calculateReturnTotal())} />
                    {shippingReturn && (
                        <SummaryRow label="Costo de envío a devolver" value={formatCurrency(shippingCost)} />
                    )}
                    <SummaryRow label="Total productos cambio" value={formatCurrency(calculateExchangeTotal())} />
                    {paidRow}
                    <SummaryRow
                        label={net > 0 ? "Diferencia a pagar" : "A devolver"}
                        value={formatCurrency(Math.abs(net))}
                        className={`border-t pt-2 text-base font-bold ${net < 0 ? 'text-destructive' : net > 0 ? 'text-success' : ''}`}
                    />
                    {debtRow}
                </CardContent>
            </Card>
        );
    }

    const productsTotal = calculateReturnTotal();
    const orderDifference = Math.max(0, (orderTotal - shippingCost) - productsTotal);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Resumen de Devolución</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
                <SummaryRow label="Valor de lo devuelto" value={formatCurrency(productsTotal)} />
                {shippingReturn && (
                    <SummaryRow label="Costo de envío a devolver" value={formatCurrency(shippingCost)} />
                )}
                {paidRow}
                <SummaryRow
                    label="A devolver"
                    value={formatCurrency(Math.abs(net))}
                    className={`border-t pt-2 text-base font-bold ${net < 0 ? 'text-destructive' : ''}`}
                />
                {debtRow}
                {paid === null && orderTotal > 0 && (
                    <SummaryRow
                        label="Diferencia con la orden"
                        value={formatCurrency(orderDifference)}
                        className="text-muted-foreground"
                    />
                )}
            </CardContent>
        </Card>
    );
};
