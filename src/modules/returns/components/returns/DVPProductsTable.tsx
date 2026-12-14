import { useState } from "react";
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
import { Plus } from "lucide-react";
import { OrderProduct, ReturnProduct } from "../../types/Returns.types";

interface DVPProductsTableProps {
    orderProducts: OrderProduct[];
    returnProducts: ReturnProduct[];
    onAddProduct: (product: OrderProduct, quantity: number) => void;
    formatCurrency: (amount: number) => string;
    isReadOnly?: boolean;
}

export const DVPProductsTable = ({
    orderProducts,
    returnProducts,
    onAddProduct,
    formatCurrency,
    isReadOnly = false,
}: DVPProductsTableProps) => {
    const [quantities, setQuantities] = useState<Record<number, number>>({});

    const isAdded = (product: OrderProduct) =>
        returnProducts.some((p) => p.product_variation_id === product.product_variation_id);

    // El máximo es lo que queda por devolver del pedido, no lo vendido.
    const getMax = (product: OrderProduct) => product.pending_quantity ?? product.quantity;

    const getQty = (product: OrderProduct) => quantities[product.product_variation_id] ?? 1;

    const handleQtyChange = (product: OrderProduct, value: string) => {
        const parsed = parseInt(value);
        const clamped = isNaN(parsed) || parsed < 1 ? 1 : Math.min(parsed, getMax(product));
        setQuantities((prev) => ({ ...prev, [product.product_variation_id]: clamped }));
    };

    const handleAdd = (product: OrderProduct) => {
        const qty = getQty(product);
        onAddProduct(product, qty);
    };

    return (
        <Table>
            <TableHeader className="[&_th]:whitespace-nowrap">
                <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>Variación</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Precio Unitario</TableHead>
                    <TableHead>Cantidad</TableHead>
                    <TableHead>Acción</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {orderProducts.map((product) => {
                    const added = isAdded(product);
                    const max = getMax(product);
                    const agotado = max <= 0;
                    // T-630: product_discount es un MONTO por unidad, no un porcentaje.
                    const unitPrice = product.product_price - (product.product_discount ?? 0);
                    return (
                        <TableRow key={product.id} className={added ? "opacity-50" : ""}>
                            <TableCell className="min-w-[200px]">{product.product_name ?? product.variations?.products?.title ?? ""}</TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                                {product.terms?.map((t) => t.term_name).join(" / ") ?? ""}
                            </TableCell>
                            <TableCell>{product.sku ?? product.variations?.sku ?? ""}</TableCell>
                            <TableCell>{formatCurrency(unitPrice)}</TableCell>
                            <TableCell>
                                {product.quantity}
                                {max < product.quantity && (
                                    <div className="text-xs text-muted-foreground">Pendiente: {max}</div>
                                )}
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center gap-2">
                                    <Input
                                        type="number"
                                        min={1}
                                        max={max}
                                        value={added || agotado ? "" : getQty(product)}
                                        onChange={(e) => handleQtyChange(product, e.target.value)}
                                        onFocus={(e) => e.target.select()}
                                        className="w-20"
                                        disabled={added || agotado || isReadOnly}
                                    />
                                    <Button
                                        type="button"
                                        size="icon"
                                        onClick={() => handleAdd(product)}
                                        disabled={added || agotado || isReadOnly}
                                    >
                                        <Plus className="w-4 h-4" />
                                    </Button>
                                </div>
                            </TableCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    );
};
