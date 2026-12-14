import React from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { OrderProduct, ReturnProduct } from "../../types/Returns.types";

interface ReturnProductsTableProps {
    orderProducts: OrderProduct[];
    returnProducts: ReturnProduct[];
    onQuantityChange: (product: OrderProduct, quantity: number) => void;
    isDVT: boolean;
    isDVP?: boolean;
    onRemoveProduct?: (variationId: number) => void;
    formatCurrency: (amount: number) => string;
}

export const ReturnProductsTable = ({
    orderProducts,
    returnProducts,
    onQuantityChange,
    isDVT,
    isDVP = false,
    onRemoveProduct,
    formatCurrency
}: ReturnProductsTableProps) => {
    // In DVP mode, we render only returnProducts rows (not all orderProducts)
    const rows = isDVP
        ? returnProducts.map((rp) => {
              const op = orderProducts.find((o) => o.product_variation_id === rp.product_variation_id);
              return { returnProduct: rp, orderProduct: op };
          })
        : orderProducts.map((op) => ({
              returnProduct: returnProducts.find((p) => p.product_variation_id === op.product_variation_id),
              orderProduct: op,
          }));

    return (
        <Table>
            <TableHeader className="[&_th]:whitespace-nowrap">
                <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>Variación</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Precio Unitario</TableHead>
                    <TableHead>Cantidad Máx.</TableHead>
                    <TableHead>Cantidad a Devolver</TableHead>
                    <TableHead>Subtotal</TableHead>
                    {isDVP && <TableHead>Acciones</TableHead>}
                </TableRow>
            </TableHeader>
            <TableBody>
                {rows.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={isDVP ? 8 : 7} className="text-center text-muted-foreground py-6">
                            Sin productos agregados
                        </TableCell>
                    </TableRow>
                )}
                {rows.map(({ returnProduct, orderProduct }) => {
                    if (!orderProduct) return null;
                    // T-630: product_discount es un MONTO por unidad, no un porcentaje.
                    const unitPrice = orderProduct.product_price - (orderProduct.product_discount ?? 0);
                    const max = orderProduct.pending_quantity ?? orderProduct.quantity;

                    return (
                        <TableRow key={orderProduct.id}>
                            <TableCell className="min-w-[200px]">{orderProduct.product_name ?? orderProduct.variations?.products?.title ?? ''}</TableCell>
                            <TableCell className="text-muted-foreground text-sm">{orderProduct.terms?.map(t => t.term_name).join(' / ') ?? ''}</TableCell>
                            <TableCell>{orderProduct.sku ?? orderProduct.variations?.sku ?? ''}</TableCell>
                            <TableCell>{formatCurrency(unitPrice)}</TableCell>
                            <TableCell>
                                {max}
                                {max < orderProduct.quantity && (
                                    <div className="text-xs text-muted-foreground">
                                        de {orderProduct.quantity} vendidas
                                    </div>
                                )}
                            </TableCell>
                            <TableCell>
                                {isDVP ? (
                                    <span>{returnProduct?.quantity ?? 0}</span>
                                ) : (
                                    <Input
                                        type="number"
                                        min="0"
                                        max={max}
                                        value={returnProduct?.quantity || 0}
                                        onChange={(e) => {
                                            const val = parseInt(e.target.value) || 0;
                                            onQuantityChange(orderProduct, Math.min(val, max));
                                        }}
                                        onFocus={(e) => e.target.select()}
                                        className="w-24"
                                        disabled={isDVT}
                                    />
                                )}
                            </TableCell>
                            <TableCell>
                                {formatCurrency((returnProduct?.quantity || 0) * unitPrice)}
                            </TableCell>
                            {isDVP && (
                                <TableCell>
                                    <Button
                                        type="button"
                                        size="icon"
                                        variant="destructive"
                                        onClick={() => onRemoveProduct?.(orderProduct.product_variation_id)}
                                    >
                                        <Trash2 className="w-4 h-4 text-white" />
                                    </Button>
                                </TableCell>
                            )}
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    );
};
