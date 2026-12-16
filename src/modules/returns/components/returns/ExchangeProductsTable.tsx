import React from "react";
import {
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Trash2 } from "lucide-react";
import { ExchangeProduct, ReturnProduct } from "../../types/Returns.types";
import { getExchangeAvailable } from "../../utils/exchangeStock";
import { cn } from "@/shared/utils/utils";
import { LineCell, MoneyCell, MoneyHead, ProductCell, ReturnLinesTable } from "./ReturnLinesTable";

interface ExchangeProductsTableProps {
    exchangeProducts: ExchangeProduct[];
    returnProducts: ReturnProduct[];
    onUpdateProduct: (index: number, field: string, value: any) => void;
    onRemoveProduct: (index: number) => void;
    formatCurrency: (amount: number) => string;
    isReadOnly?: boolean;
}

export const ExchangeProductsTable = ({
    exchangeProducts,
    returnProducts,
    onUpdateProduct,
    onRemoveProduct,
    formatCurrency,
    isReadOnly = false,
}: ExchangeProductsTableProps) => {
    return (
        <ReturnLinesTable>
            <TableHeader>
                <TableRow>
                    <TableHead>Producto</TableHead>
                    <MoneyHead>Precio unitario</MoneyHead>
                    <TableHead>Cantidad</TableHead>
                    <TableHead>Dscto. %</TableHead>
                    <MoneyHead>Subtotal</MoneyHead>
                    {/* <TableHead>Vinculado a</TableHead> */}
                    {!isReadOnly && <TableHead aria-label="Quitar" />}
                </TableRow>
            </TableHeader>
            <TableBody>
                {exchangeProducts.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={isReadOnly ? 5 : 6} className="text-center text-muted-foreground py-6">
                            Sin productos agregados
                        </TableCell>
                    </TableRow>
                )}
                {exchangeProducts.map((product, index) => {
                    const available = isReadOnly
                        ? null
                        : getExchangeAvailable(index, exchangeProducts, returnProducts);
                    const exceedsStock = available !== null && product.quantity > available;
                    return (
                    <TableRow key={index}>
                        <ProductCell
                            name={product.product_name}
                            variation={product.variation_name}
                            sku={product.sku}
                        />
                        <MoneyCell label="Precio unitario">
                            {isReadOnly ? formatCurrency(product.price) : (
                                <Input
                                    type="number"
                                    step="0.01"
                                    value={product.price}
                                    onChange={(e) => onUpdateProduct(index, "price", parseFloat(e.target.value) || 0)}
                                    className="ml-auto w-24 text-right max-xl:ml-0"
                                />
                            )}
                        </MoneyCell>
                        <LineCell label="Cantidad">
                            {isReadOnly ? product.quantity : (
                                <Input
                                    type="number"
                                    min="1"
                                    value={product.quantity}
                                    onChange={(e) => onUpdateProduct(index, "quantity", parseInt(e.target.value) || 1)}
                                    aria-invalid={exceedsStock}
                                    className={cn("w-16", exceedsStock && "border-destructive")}
                                />
                            )}
                            {available !== null && (
                                <p className={cn(
                                    "mt-1 whitespace-nowrap text-xs",
                                    exceedsStock ? "text-destructive" : "text-muted-foreground",
                                )}>
                                    Disp.: {available}
                                </p>
                            )}
                        </LineCell>
                        <LineCell label="Dscto. %">
                            {isReadOnly ? `${product.discount}%` : (
                                <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={product.discount}
                                    onChange={(e) => onUpdateProduct(index, "discount", parseFloat(e.target.value) || 0)}
                                    className="w-16"
                                />
                            )}
                        </LineCell>
                        <MoneyCell label="Subtotal" className="font-semibold">
                            {formatCurrency(product.price * (1 - product.discount / 100) * product.quantity)}
                        </MoneyCell>
                        {/* <TableCell>
                            <Select
                                value={product.linked_return_index?.toString() || ""}
                                onValueChange={(v) => onUpdateProduct(index, "linked_return_index", v ? parseInt(v) : null)}
                                disabled={isReadOnly}
                            >
                                <SelectTrigger className="w-40">
                                    <SelectValue placeholder="Sin vincular" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="null">Sin vincular</SelectItem>
                                    {returnProducts.map((rp, rpIndex) => (
                                        <SelectItem key={rpIndex} value={rpIndex.toString()}>
                                            {rp.product_name} (x{rp.quantity})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </TableCell> */}
                        {!isReadOnly && (
                            <TableCell>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => onRemoveProduct(index)}
                                >
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </TableCell>
                        )}
                    </TableRow>
                    );
                })}
            </TableBody>
        </ReturnLinesTable>
    );
};
