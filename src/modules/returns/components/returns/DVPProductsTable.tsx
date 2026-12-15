import { useState } from "react";
import {
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { OrderProduct, ReturnProduct } from "../../types/Returns.types";
import { LineCell, MoneyCell, MoneyHead, ProductCell, ReturnLinesTable } from "./ReturnLinesTable";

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
        <ReturnLinesTable>
            <TableHeader>
                <TableRow>
                    <TableHead>Producto</TableHead>
                    <MoneyHead>Precio unitario</MoneyHead>
                    <TableHead>Cantidad</TableHead>
                    <TableHead>Agregar</TableHead>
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
                            <ProductCell
                                name={product.product_name ?? product.variations?.products?.title}
                                variation={product.terms?.map((t) => t.term_name).join(" / ")}
                                sku={product.sku ?? product.variations?.sku}
                            />
                            <MoneyCell label="Precio unitario">{formatCurrency(unitPrice)}</MoneyCell>
                            <LineCell label="Cantidad">
                                {product.quantity}
                                {max < product.quantity && (
                                    <div className="whitespace-nowrap text-xs text-muted-foreground">Pendiente: {max}</div>
                                )}
                            </LineCell>
                            <LineCell label="Agregar">
                                <div className="flex items-center gap-2">
                                    <Input
                                        type="number"
                                        min={1}
                                        max={max}
                                        value={added || agotado ? "" : getQty(product)}
                                        onChange={(e) => handleQtyChange(product, e.target.value)}
                                        onFocus={(e) => e.target.select()}
                                        className="w-16"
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
                            </LineCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </ReturnLinesTable>
    );
};
