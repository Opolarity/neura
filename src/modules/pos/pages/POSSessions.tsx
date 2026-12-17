import { SkeletonCell, TableLoadingArea, TableSkeletonRows } from "@/shared/components/table-loading";
import { useState } from "react";
import { usePOSSessions } from "../hooks/usePOSSessions";
import POSSessionsFilterModal from "../components/POSSessionsFilterModal";
import POSSessionDetailDialog from "../components/POSSessionDetailDialog";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader } from
"@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow } from
"@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue } from
"@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { Search, Eye, ListFilter } from "lucide-react";
import { formatDateTime } from "@/shared/utils/date";
import PaginationBar from "@/shared/components/pagination-bar/PaginationBar";
import { useNavigate } from "react-router-dom";
import { formatCurrency } from "@/modules/sales/adapters/POS.adapter";

const POSSessions = () => {
  const navigate = useNavigate();
  const [detailSessionId, setDetailSessionId] = useState<number | null>(null);
  const {
    sessions,
    loading,
    search,
    filters,
    pagination,
    filtersOpen,
    setFiltersOpen,
    filterValues,
    activeFilterCount,
    onSearchChange,
    onOrderChange,
    onApplyFilters,
    onPageChange,
    handlePageSizeChange,
    goToOpenPOS
  } = usePOSSessions();

  return (
    <div className="h-full min-h-0 flex flex-col gap-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-foreground">Sesiones de punto de venta</h1>
        <Button onClick={goToOpenPOS}>Ir a Punto de Venta</Button>
      </div>

      {/* Filter Modal */}
      <POSSessionsFilterModal
        filters={filterValues}
        isOpen={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        onApply={onApplyFilters} />


      <Card className="flex flex-col min-h-0 overflow-hidden">
        <CardHeader className="!p-4">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                type="text"
                placeholder="Buscar por usuario, sucursal..."
                className="pl-10 pr-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground" />

            </div>

            <TooltipIconButton
              variant={activeFilterCount > 0 ? "default" : "outline"}
              onClick={() => setFiltersOpen(true)}
              icon={<ListFilter className="w-4 h-4" />}
              label="Filtros">

              {activeFilterCount > 0 &&
              <Badge variant="secondary" className="absolute -right-2 -top-2 px-1.5 py-0 text-xs">
                  {activeFilterCount}
                </Badge>
              }
            </TooltipIconButton>

            <Select value={filters.orderBy} onValueChange={onOrderChange}>
              <SelectTrigger className="w-auto min-w-[200px]">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date-desc">Fecha (más reciente)</SelectItem>
                <SelectItem value="date-asc">Fecha (más antigua)</SelectItem>
                <SelectItem value="sales-desc">Ventas (mayor a menor)</SelectItem>
                <SelectItem value="sales-asc">Ventas (menor a mayor)</SelectItem>
                <SelectItem value="opening-diff-desc">Dif. apertura (mayor)</SelectItem>
                <SelectItem value="opening-diff-asc">Dif. apertura (menor)</SelectItem>
                <SelectItem value="closing-diff-desc">Dif. cierre (mayor)</SelectItem>
                <SelectItem value="closing-diff-asc">Dif. cierre (menor)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
          <TableLoadingArea loading={loading} rowCount={sessions.length} className="h-full">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sucursal</TableHead>
                  <TableHead>Apertura</TableHead>
                  <TableHead>Cierre</TableHead>
                  <TableHead className="text-right">Dif. apertura</TableHead>
                  <TableHead className="text-right">Dif. cierre</TableHead>
                  <TableHead className="text-right">Total ventas</TableHead>
                  <TableHead className="text-right">Monto cierre</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead className="text-center">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && sessions.length === 0 ?
                <TableSkeletonRows rows={pagination.p_size}>
                  <SkeletonCell />
                  <SkeletonCell />
                  <SkeletonCell variant="badge" />
                  <SkeletonCell align="right" className="w-16" />
                  <SkeletonCell align="right" className="w-16" />
                  <SkeletonCell align="right" className="w-16" />
                  <SkeletonCell align="right" className="w-16" />
                  <SkeletonCell />
                  <SkeletonCell variant="actions" count={1} align="center" />
                </TableSkeletonRows> :
                sessions.length === 0 ?
                <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      {search ? "No se encontraron sesiones" : "No hay sesiones registradas"}
                    </TableCell>
                  </TableRow> :

                sessions.map((session) =>
                <TableRow key={session.id}>
                      <TableCell>{session.branchName}</TableCell>
                      <TableCell>
                        {formatDateTime(session.openedAt)}
                      </TableCell>
                      <TableCell>
                        {session.closedAt ?
                    formatDateTime(session.closedAt) :
                    session.statusCode === "OPE" ?
                    <Badge variant="default">Abierto</Badge> :
                    "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <span
                      className={
                      session.openingDifference < 0 ?
                      "text-destructive" :
                      session.openingDifference > 0 ?
                      "text-success" :
                      ""
                      }>

                          S/ {formatCurrency(session.openingDifference)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        {session.difference !== null ?
                    <span
                      className={
                      session.difference < 0 ?
                      "text-destructive" :
                      session.difference > 0 ?
                      "text-success" :
                      ""
                      }>

                            S/ {formatCurrency(session.difference)}
                          </span> :
                    "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {session.totalSales !== null ?
                    `S/ ${formatCurrency(session.totalSales)}` :
                    "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {session.closingAmount !== null ?
                    `S/ ${formatCurrency(session.closingAmount)}` :
                    "—"}
                      </TableCell>
                      <TableCell>{session.userName}</TableCell>
                      <TableCell className="text-center">
                        <Button variant="outline" size="sm" onClick={() => setDetailSessionId(session.id)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                )
                }
              </TableBody>
            </Table>
          </TableLoadingArea>
        </CardContent>

        <CardFooter className="!p-0">
          <PaginationBar
            pagination={pagination}
            onPageChange={onPageChange}
            onPageSizeChange={handlePageSizeChange} />

        </CardFooter>
      </Card>
      <POSSessionDetailDialog
        sessionId={detailSessionId}
        open={detailSessionId !== null}
        onOpenChange={(open) => { if (!open) setDetailSessionId(null); }}
      />
    </div>);

};

export default POSSessions;