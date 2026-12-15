import {
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { OrderProduct } from "../../types/Returns.types";
import { LineCell, MoneyCell, MoneyHead, ProductCell, ReturnLinesTable } from "./ReturnLinesTable";

interface OrderProductsInfoTableProps {
    orderProducts: OrderProduct[];
    formatCurrency: (amount: number) => string;
}

export const OrderProductsInfoTable = ({ orderProducts, formatCurrency }: OrderProductsInfoTableProps) => {
    return (
        <ReturnLinesTable>
            <TableHeader>
                <TableRow>
                    <TableHead>Producto</TableHead>
                    <MoneyHead>Precio unitario</MoneyHead>
                    <TableHead>Cantidad</TableHead>
                    <MoneyHead>Subtotal</MoneyHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {orderProducts.map((product) => {
                    // T-630: product_discount es un MONTO por unidad, no un porcentaje.
                    const unitPrice = product.product_price - product.product_discount;
                    return (
                        <TableRow key={product.id}>
                            <ProductCell
                                name={product.product_name ?? product.variations?.products?.title}
                                variation={product.terms?.map((t) => t.term_name).join(" / ")}
                                sku={product.sku ?? product.variations?.sku}
                            />
                            <MoneyCell label="Precio unitario">{formatCurrency(unitPrice)}</MoneyCell>
                            <LineCell label="Cantidad">{product.quantity}</LineCell>
                            <MoneyCell label="Subtotal" className="font-semibold">
                                {formatCurrency(unitPrice * product.quantity)}
                            </MoneyCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </ReturnLinesTable>
    );
};
