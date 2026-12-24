import { Fragment } from "react";
import { Loader2 } from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableStatusRow } from "@/shared/components/table-loading";
import { formatDateDisplay } from "@/shared/utils/date";
import { cn } from "@/shared/utils/utils";
import Pagination, { PaginationState } from "@/shared/components/pagination/Pagination";
import type { ReturnableOrder, ReturnType } from "../../types/Returns.types";
import {
    getOrderChoices,
    getPendingLabel,
    getTypeBlockedReason,
    isSelectable,
    type ReturnChoice,
    type ReturnTypeCode,
} from "../../utils/returnableOrder";
import { OrderStatusBadges } from "./OrderStatusBadges";
import { ReturnChoices } from "./ReturnChoices";

/** Al abrirse, las opciones quedan a la vista aunque el pedido sea el último. */
const scrollIntoView = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: "nearest" });

interface OrderSelectionTableProps {
    /** Tipo ya elegido: tocar el pedido abre el formulario sin más preguntas. */
    typeCode: ReturnTypeCode | null;
    items: ReturnableOrder[];
    pagination: PaginationState;
    loading: boolean;
    /** Pedido con sus opciones abiertas. */
    selected: ReturnableOrder | null;
    onSelect: (item: ReturnableOrder | null) => void;
    returnTypes: ReturnType[];
    confirmingKey: string | null;
    onChoose: (choice: ReturnChoice, order: ReturnableOrder) => void;
    onPageChange: (page: number) => void;
    formatCurrency: (amount: number) => string;
}

export const OrderSelectionTable = ({
    typeCode,
    items,
    pagination,
    loading,
    selected,
    onSelect,
    returnTypes,
    confirmingKey,
    onChoose,
    onPageChange,
    formatCurrency,
}: OrderSelectionTableProps) => (
    <div className="space-y-2">
        <TableLoadingArea
            loading={loading}
            rowCount={items.length}
            className="border rounded-lg overflow-hidden"
        >
            <Table className="[&_th]:h-auto [&_th]:px-3 [&_th]:py-3 [&_th]:leading-tight [&_td]:px-3 [&_td]:py-3">
                <TableHeader>
                    <TableRow>
                        <TableHead>Pedido</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead className="text-right max-sm:hidden">Total</TableHead>
                        <TableHead className="max-sm:hidden">Estado</TableHead>
                        <TableHead className="whitespace-nowrap max-sm:hidden">Por devolver</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableStatusRow
                        loading={loading}
                        rowCount={items.length}
                        colSpan={5}
                        skeletonRows={pagination.p_size}
                        skeleton={
                            <>
                                <SkeletonCell lines={2} className="w-16" />
                                <SkeletonCell lines={2} className="w-40" />
                                <SkeletonCell align="right" className="w-16" cellClassName="max-sm:hidden" />
                                <SkeletonCell variant="badge" cellClassName="max-sm:hidden" />
                                <SkeletonCell className="w-12" cellClassName="max-sm:hidden" />
                            </>
                        }
                        empty="No se encontraron pedidos"
                    />
                    {items.map((item) => {
                        const client =
                            [item.customer_name, item.customer_lastname].filter(Boolean).join(" ").trim() || "-";
                        const date = item.date || item.created_at;
                        const choices = getOrderChoices(item, typeCode);
                        const blockedReason = getTypeBlockedReason(item, typeCode);
                        const selectable = isSelectable(item) && !blockedReason;
                        // Un cambio puede salir de la venta o de un cambio anterior: solo ahí se pregunta.
                        const direct = typeCode && choices.length === 1 ? choices[0] : null;
                        const isPicked = selected?.id === item.id;
                        const isOpen = isPicked && !direct;
                        const toggle = () => {
                            if (!selectable || confirmingKey) return;
                            if (direct) onChoose(direct, item);
                            else onSelect(isOpen ? null : item);
                        };

                        return (
                            <Fragment key={item.id}>
                                <TableRow
                                    role="button"
                                    tabIndex={selectable ? 0 : -1}
                                    aria-disabled={!selectable}
                                    aria-expanded={selectable && !direct ? isOpen : undefined}
                                    data-state={isPicked ? "selected" : undefined}
                                    title={
                                        selectable
                                            ? undefined
                                            : blockedReason ?? "Este pedido ya no tiene productos por devolver ni cambiar"
                                    }
                                    className={cn(
                                        selectable
                                            ? "cursor-pointer focus-visible:bg-muted focus-visible:outline-none"
                                            : "cursor-not-allowed text-muted-foreground",
                                    )}
                                    onClick={toggle}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            toggle();
                                        }
                                    }}
                                >
                                    <TableCell className="whitespace-nowrap">
                                        <p className="flex items-center gap-1.5 font-medium">
                                            #{item.id}
                                            {direct && isPicked && confirmingKey && <Loader2 className="h-4 w-4 animate-spin" />}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {date ? formatDateDisplay(date) : "-"}
                                        </p>
                                    </TableCell>
                                    <TableCell className="w-full [overflow-wrap:anywhere]">
                                        <p className="line-clamp-2" title={client}>{client}</p>
                                        {item.document_number && (
                                            <p className="text-xs text-muted-foreground">{item.document_number}</p>
                                        )}
                                        {blockedReason && <p className="text-xs">{blockedReason}</p>}
                                        {/* En celular el resto de columnas va aquí: no caben */}
                                        <div className="mt-1 space-y-1 sm:hidden">
                                            <p className="text-xs tabular-nums">
                                                {formatCurrency(item.total)} · Por devolver: {getPendingLabel(item).toLowerCase()}
                                            </p>
                                            <OrderStatusBadges order={item} />
                                        </div>
                                    </TableCell>
                                    <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums max-sm:hidden">
                                        {formatCurrency(item.total)}
                                    </TableCell>
                                    <TableCell className="max-sm:hidden md:min-w-[15.5rem]">
                                        <OrderStatusBadges order={item} />
                                    </TableCell>
                                    <TableCell className="whitespace-nowrap tabular-nums max-sm:hidden">
                                        {getPendingLabel(item)}
                                    </TableCell>
                                </TableRow>
                                {isOpen && (
                                    <TableRow className="bg-muted even:bg-muted">
                                        <TableCell colSpan={5} className="!pt-0">
                                            <div ref={scrollIntoView}>
                                                <ReturnChoices
                                                    order={item}
                                                    choices={choices}
                                                    returnTypes={returnTypes}
                                                    confirmingKey={confirmingKey}
                                                    onChoose={(choice) => onChoose(choice, item)}
                                                />
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </Fragment>
                        );
                    })}
                </TableBody>
            </Table>
        </TableLoadingArea>
        <div className="flex justify-center">
            <Pagination pagination={pagination} onPageChange={onPageChange} />
        </div>
    </div>
);
