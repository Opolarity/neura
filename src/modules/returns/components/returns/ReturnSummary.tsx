import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ReturnSummaryProps {
    isCAM: boolean;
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
    orderTotal = 0,
    calculateReturnTotal,
    calculateExchangeTotal,
    shippingReturn,
    shippingCost,
    formatCurrency
}: ReturnSummaryProps) => {
    if (isCAM) {
        const camReturnTotal = calculateReturnTotal() + (shippingReturn ? shippingCost : 0);
        const camDifference = calculateExchangeTotal() - camReturnTotal;
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Resumen de Cambio</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                    <SummaryRow label="Total productos devueltos" value={formatCurrency(calculateReturnTotal())} />
                    {shippingReturn && (
                        <SummaryRow label="Costo de envío a devolver" value={formatCurrency(shippingCost)} />
                    )}
                    <SummaryRow label="Total productos cambio" value={formatCurrency(calculateExchangeTotal())} />
                    <SummaryRow
                        label={camDifference < 0 ? "A reembolsar" : "Diferencia a pagar"}
                        value={formatCurrency(camDifference)}
                        className={`border-t pt-2 text-base font-bold ${camDifference < 0 ? 'text-destructive' : camDifference > 0 ? 'text-success' : ''}`}
                    />
                </CardContent>
            </Card>
        );
    }

    const productsTotal = calculateReturnTotal();
    const refundWithShipping = productsTotal + (shippingReturn ? shippingCost : 0);
    const orderDifference = Math.max(0, (orderTotal - shippingCost) - productsTotal);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Resumen de Devolución</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
                <SummaryRow label="Total productos a devolver" value={formatCurrency(productsTotal)} />
                {shippingReturn && (
                    <SummaryRow label="Costo de envío a devolver" value={formatCurrency(shippingCost)} />
                )}
                <SummaryRow
                    label="Total a reembolsar"
                    value={formatCurrency(-refundWithShipping)}
                    className="border-t pt-2 text-base font-bold text-destructive"
                />
                {orderTotal > 0 && (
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
