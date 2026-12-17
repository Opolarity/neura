import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableStatusRow } from "@/shared/components/table-loading";
import Pagination, { PaginationState } from "@/shared/components/pagination/Pagination";
import { formatDateDisplay } from "@/shared/utils/date";

interface OrderSelectionTableProps {
    items: any[];
    pagination: PaginationState;
    loading: boolean;
    selectedId?: number;
    sourceType: "orders" | "returns";
    onSelect: (item: any) => void;
    onPageChange: (page: number) => void;
    formatCurrency: (amount: number) => string;
}

export const OrderSelectionTable = ({
    items,
    pagination,
    loading,
    selectedId,
    sourceType,
    onSelect,
    onPageChange,
    formatCurrency,
}: OrderSelectionTableProps) => {
    return (
        <div className="space-y-2">
            <TableLoadingArea
                loading={loading}
                rowCount={items.length}
                className="border rounded-lg overflow-hidden"
            >
                <Table className="[&_th]:h-auto [&_th]:px-3 [&_th]:py-3 [&_th]:leading-tight [&_td]:px-3 [&_td]:py-3">
                    <TableHeader>
                        <TableRow>
                            <TableHead>{sourceType === "returns" ? "ID retorno" : "ID venta"}</TableHead>
                            <TableHead>
                                {sourceType === "returns" ? "Doc. cliente" : "Cliente"}
                            </TableHead>
                            <TableHead className="text-right">
                                {sourceType === "returns" ? "Monto devuelto" : "Total"}
                            </TableHead>
                            <TableHead className="max-sm:hidden">Fecha</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableStatusRow
                            loading={loading}
                            rowCount={items.length}
                            colSpan={4}
                            skeletonRows={pagination.p_size}
                            skeleton={
                              <>
                                <SkeletonCell />
                                <SkeletonCell lines={2} />
                                <SkeletonCell align="right" className="w-16" />
                                <SkeletonCell cellClassName="max-sm:hidden" />
                              </>
                            }
                            empty="No se encontraron resultados"
                        />
                        {items.map((item) => {
                            const clientLabel =
                                item.customer_name ||
                                item.customer_document_number ||
                                "-";
                            const amount = item.total ?? item.total_refund_amount ?? 0;
                            const dateStr = item.date || item.created_at;
                            const date = dateStr ? formatDateDisplay(dateStr) : "-";

                            return (
                                <TableRow
                                    key={item.id}
                                    className={`cursor-pointer transition-colors ${selectedId === item.id
                                        ? "bg-primary/10 border-l-4 border-l-primary"
                                        : "hover:bg-accent"
                                        }`}
                                    onClick={() => onSelect(item)}
                                >
                                    <TableCell>#{item.id}</TableCell>
                                    <TableCell className="w-full [overflow-wrap:anywhere]">
                                        <p className="line-clamp-2" title={clientLabel}>{clientLabel}</p>
                                        {item.document_number && (
                                            <p className="text-xs text-muted-foreground">
                                                {item.document_number}
                                            </p>
                                        )}
                                        {/* En celular la fecha va aquí: la columna no cabe */}
                                        <p className="text-xs text-muted-foreground sm:hidden">{date}</p>
                                    </TableCell>
                                    <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums">
                                        {formatCurrency(amount)}
                                    </TableCell>
                                    <TableCell className="max-sm:hidden">{date}</TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </TableLoadingArea>
            <div className="flex justify-center">
                <Pagination
                    pagination={pagination}
                    onPageChange={onPageChange}
                />
            </div>
        </div>
    );
};
