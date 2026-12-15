import { ReactNode } from "react";
import { Table, TableCell, TableHead } from "@/components/ui/table";
import { cn } from "@/shared/utils/utils";

/**
 * Piezas comunes de las tablas de productos de crear y editar. No llevan scroll
 * horizontal: el producto ocupa el ancho que sobra y parte el texto, y el dinero
 * nunca se corta. Por debajo de `lg` cada producto se apila, con el nombre arriba
 * y el resto de datos debajo con su etiqueta.
 */
export const ReturnLinesTable = ({ children }: { children: ReactNode }) => (
    <Table
        className={cn(
            "[&_th]:h-auto [&_th]:px-2 [&_th]:py-2 [&_th]:leading-tight [&_td]:px-2 [&_td]:py-3",
            "max-lg:block max-lg:[&_thead]:hidden max-lg:[&_tbody]:block",
            "max-lg:[&_tr]:flex max-lg:[&_tr]:flex-wrap max-lg:[&_tr]:gap-x-4 max-lg:[&_tr]:py-2",
            "max-lg:[&_td]:block max-lg:[&_td]:py-1 max-lg:[&_td]:text-left",
        )}
    >
        {children}
    </Table>
);

export const MoneyHead = ({ children }: { children: ReactNode }) => (
    <TableHead className="text-right">{children}</TableHead>
);

interface ProductCellProps {
    name?: string;
    variation?: string;
    sku?: string;
}

export const ProductCell = ({ name, variation, sku }: ProductCellProps) => (
    <TableCell className="w-full [overflow-wrap:anywhere]">
        <p className="line-clamp-2" title={name}>{name}</p>
        <p className="text-xs text-muted-foreground">
            {[variation, sku].filter(Boolean).join(" · ")}
        </p>
    </TableCell>
);

interface LineCellProps {
    /** Nombre de la columna; se ve cuando la fila está apilada. */
    label: string;
    children: ReactNode;
    className?: string;
}

export const LineCell = ({ label, children, className }: LineCellProps) => (
    <TableCell
        data-label={label}
        className={cn(
            "max-lg:before:block max-lg:before:text-xs max-lg:before:font-normal",
            "max-lg:before:text-muted-foreground max-lg:before:content-[attr(data-label)]",
            className,
        )}
    >
        {children}
    </TableCell>
);

export const MoneyCell = ({ className, ...props }: LineCellProps) => (
    <LineCell
        className={cn("whitespace-nowrap text-right font-medium tabular-nums", className)}
        {...props}
    />
);
