import { useState } from "react";
import { ChevronDown, Eye, FileText, Loader2, Search, SquarePen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableSkeletonRows } from "@/shared/components/table-loading";
import PaginationBar from "@/shared/components/pagination-bar/PaginationBar";
import { QuotationLines } from "../../hooks/useQuotationLines";
import { QuotationServiceApi, ServiceTab } from "../../types/Quotations.types";
import { linePaymentStatus } from "../../utils/linePayment";
import { formatAmount, formatUnitAmount } from "../../utils/quotationAmounts";

interface QuotationLinesSectionProps {
  kind: ServiceTab;
  lines: QuotationLines;
  viewOnly: boolean;
  /** Lo marcado en ESTA tabla, también en páginas que no se ven. */
  selectedRows: QuotationServiceApi[];
  onToggle: (service: QuotationServiceApi) => void;
  onToggleAll: () => void;
  onSearch: (term: string) => void;
  printing: boolean;
  onPrint: () => void;
  onBulkSituation: () => void;
  onBulkIngreso: () => void;
  onView: (service: QuotationServiceApi) => void;
  onEdit: (service: QuotationServiceApi) => void;
}

/**
 * Las líneas de un tipo --servicios o materiales-- de una cotización, con su
 * papel: la Orden de Compra lleva todos los materiales y la de Servicio todos
 * los servicios. El detalle pinta una sección por cada tipo que haya.
 */
export const QuotationLinesSection = ({
  kind,
  lines,
  viewOnly,
  selectedRows,
  onToggle,
  onToggleAll,
  onSearch,
  printing,
  onPrint,
  onBulkSituation,
  onBulkIngreso,
  onView,
  onEdit,
}: QuotationLinesSectionProps) => {
  const { services, loading, pagination } = lines;
  const [searchInput, setSearchInput] = useState("");

  const allPageSelected =
    services.length > 0 &&
    services.every((service) => selectedRows.some((row) => row.id === service.id));

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>{kind === "MATERIAL" ? "Materiales" : "Servicios"}</CardTitle>
          <Button
            size="sm"
            variant="outline"
            className="gap-2"
            disabled={printing}
            onClick={onPrint}
          >
            {printing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            {kind === "MATERIAL" ? "Orden de Compra" : "Orden de Servicio"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="flex items-center gap-3 px-4 py-2">
          <div className="flex flex-row gap-2">
            <Input
              placeholder="Buscar por descripción..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSearch(searchInput);
              }}
            />
            <Button
              className="flex-shrink-0"
              size="icon"
              variant="outline"
              type="button"
              onClick={() => onSearch(searchInput)}
            >
              <Search />
            </Button>
          </div>
          {!viewOnly && selectedRows.length > 0 && (
            <>
              <span className="text-sm text-muted-foreground">
                {selectedRows.length} seleccionado(s)
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    Cambios masivos
                    <ChevronDown className="ml-1 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={onBulkSituation}>
                    Cambiar estado
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onBulkIngreso}>
                    Ingreso de mercadería
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
        <TableLoadingArea loading={loading} rowCount={services.length} className="h-full">
          <Table>
            <TableHeader>
              <TableRow>
                {!viewOnly && (
                  <TableHead className="w-10">
                    <Checkbox
                      checked={allPageSelected}
                      onCheckedChange={onToggleAll}
                    />
                  </TableHead>
                )}
                <TableHead>#</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead className="text-right">Cantidad</TableHead>
                <TableHead>Situación</TableHead>
                <TableHead className="text-right">Precio uni.</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Pagado</TableHead>
                <TableHead className="text-right">Pendiente</TableHead>
                <TableHead>Pago</TableHead>
                <TableHead className="text-center">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && services.length === 0 ? (
                <TableSkeletonRows rows={pagination.p_size}>
                  {!viewOnly && <SkeletonCell variant="checkbox" />}
                  <SkeletonCell className="w-6" />
                  <SkeletonCell className="w-40" />
                  <SkeletonCell align="right" className="w-12" />
                  <SkeletonCell variant="badge" />
                  <SkeletonCell align="right" className="w-16" />
                  <SkeletonCell align="right" className="w-16" />
                  <SkeletonCell align="right" className="w-16" />
                  <SkeletonCell align="right" className="w-16" />
                  <SkeletonCell variant="badge" />
                  <SkeletonCell
                    variant="actions"
                    count={viewOnly ? 1 : 2}
                    align="center"
                  />
                </TableSkeletonRows>
              ) : services.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={viewOnly ? 10 : 11}
                    className="text-center py-8 text-muted-foreground"
                  >
                    Ninguna línea coincide con la búsqueda
                  </TableCell>
                </TableRow>
              ) : (
                services.map((service, index) => {
                  const s = service.last_situation;
                  const payment = linePaymentStatus(service);
                  return (
                    <TableRow key={service.id}>
                      {!viewOnly && (
                        <TableCell>
                          <Checkbox
                            checked={selectedRows.some((row) => row.id === service.id)}
                            onCheckedChange={() => onToggle(service)}
                          />
                        </TableCell>
                      )}
                      <TableCell className="font-medium text-muted-foreground">
                        {index + 1}
                      </TableCell>
                      <TableCell>{service.description}</TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        {/* Lo PEDIDO: de la orden si la línea está
                            vinculada, y si no lo tecleado. `s.quantity` de
                            la situación vigente es otra cosa — lo último
                            registrado, que tras un avance ya no es lo que
                            se pidió. */}
                        {service.requested_quantity !== null &&
                        service.requested_quantity !== undefined
                          ? `${service.requested_quantity} ${s?.measurement_unit ?? ""}`.trim()
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {s?.situation_name ? (
                          <Badge variant="secondary">{s.situation_name}</Badge>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {/* Entre lo PEDIDO: repartir el precio entre lo
                            que sobrevivió a la merma inflaba el unitario. */}
                        {formatUnitAmount(s?.price, service.requested_quantity)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {formatAmount(s?.price)}
                      </TableCell>
                      {/* Mientras no se deba nada no hay pago del que hablar. */}
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {payment || Number(service.paid ?? 0) > 0
                          ? formatAmount(Number(service.paid ?? 0))
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {payment ? formatAmount(Number(service.pending ?? 0)) : "—"}
                      </TableCell>
                      <TableCell>
                        {payment ? (
                          <Badge variant={payment.variant}>{payment.label}</Badge>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onView(service)}
                            title="Ver detalle"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          {!viewOnly && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onEdit(service)}
                              title="Editar"
                            >
                              <SquarePen className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableLoadingArea>
        <PaginationBar
          pagination={pagination}
          onPageChange={lines.onPageChange}
          onPageSizeChange={lines.onPageSizeChange}
        />
      </CardContent>
    </Card>
  );
};
