import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DeselectConfirmDialog,
  SelectionCheckbox,
  SelectionExport,
  useRowSelection,
} from '@/shared/components/selection-guard';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from '@/shared/hooks/use-toast';
import { EmptyReportState, ReportCard } from '../shared/ReportScaffold';
import { formatNumber } from '../shared/reportChartUtils';
import { inventoryService } from '../../services/reports.service';
import { generateLowStockReportExcel } from '../../utils/generateLowStockReportExcel';
import type { LowStockProductItem } from '../../types/reports.types';
import type { InventoryDashboardState } from '../../hooks/useInventoryDashboard';
import { toastError } from "@/shared/utils/toastError";
import { SkeletonCell, TableLoadingArea, TableSkeletonRows } from '@/shared/components/table-loading';
import { isQueryReloading } from '../../utils/queryLoading';

/** Tope de filas del export: la bandeja es para reponer, no para volcar el catálogo. */
const EXPORT_MAX = 1000;

/**
 * T-269 · Bandeja de reposición.
 *
 * Lee `sp_rpt_low_stock_products`, que aplica exactamente la misma definición
 * que la alerta de la campana y que el indicador de los listados
 * (`vw_sku_effective_stock`). Sin filtro de almacén, su total coincide con el
 * KPI "Stock bajo" de esta misma pantalla.
 */
export function LowStockProductsTable({ dash }: { dash: InventoryDashboardState }) {
  const [exporting, setExporting] = useState(false);
  const report = dash.lowStockProducts.data;
  const loading = isQueryReloading(dash.lowStockProducts);
  const total = report?.page.total ?? 0;
  const rows = report?.data ?? [];
  const totalPages = Math.ceil(total / dash.lowStockPageSize);

  const warehouseName =
    dash.warehouses.data?.find((w) => w.id === dash.warehouseId)?.name ?? null;

  // La lista completa (hasta EXPORT_MAX), no solo la página visible.
  const fetchAllFiltered = () =>
    inventoryService.getLowStockProducts(
      dash.warehouseId,
      dash.threshold ?? undefined,
      1,
      EXPORT_MAX,
      dash.lowStockSearch || undefined,
    );

  const selection = useRowSelection<LowStockProductItem>({
    pageKeys: rows.map((item) => item.product_variation_id),
    total: Math.min(total, EXPORT_MAX),
    getKey: (item) => item.product_variation_id,
    fetchAll: async () => (await fetchAllFiltered()).data,
  });

  // El almacén y el umbral se aplican desde la barra del reporte: cambian las
  // filas, así que lo marcado se suelta.
  const { clear } = selection;
  useEffect(() => {
    clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dash.warehouseId, dash.threshold]);

  // El buscador se aplica con la lupa o Enter.
  const [searchText, setSearchText] = useState(dash.lowStockSearch);
  const handleSearch = () => {
    if (searchText !== dash.lowStockSearch) {
      selection.guard(() => dash.setLowStockSearch(searchText));
    }
  };

  async function handleExport() {
    if (dash.threshold === null) return;
    setExporting(true);
    try {
      const full = await fetchAllFiltered();
      const exported = selection.pick(full.data);
      if (!exported.length) {
        toast({ title: 'No hay productos bajo el umbral para exportar', variant: 'info' });
        return;
      }
      generateLowStockReportExcel(exported, dash.threshold, warehouseName);
      if (selection.count === 0 && full.page.total > EXPORT_MAX) {
        toast({
          title: `Se exportaron los primeros ${EXPORT_MAX} de ${full.page.total} SKUs`,
          variant: 'info',
        });
      }
    } catch (error) {
      console.error(error);
      toastError(error, 'No se pudo generar el export');
    } finally {
      setExporting(false);
    }
  }

  return (
    <ReportCard
      info="Lista para reponer: los SKUs cuyo stock efectivo está en o por debajo del umbral configurado en Configuración → Negocio → Operación. Usa la misma definición que la alerta de la campana, así que sin filtro de almacén el total coincide con el KPI de stock bajo. La descarga trae hasta 1.000 filas."
      title="Productos bajo el umbral (reposición)"
      actions={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Badge variant="warning">{formatNumber(total)} SKUs</Badge>
          <div className="flex gap-2">
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Producto o SKU"
              className="w-[220px]"
            />
            <Button variant="outline" onClick={handleSearch} aria-label="Buscar">
              <Search className="h-4 w-4" />
            </Button>
          </div>
          <SelectionExport
            selection={selection}
            onExport={handleExport}
            exporting={exporting}
            disabled={dash.threshold === null || total === 0}
          />
        </div>
      }
    >
      {dash.threshold === null ? (
        <EmptyReportState>
          Umbral de stock bajo no configurado. Definilo en Configuración → Negocio → Operación.
        </EmptyReportState>
      ) : !loading && rows.length === 0 ? (
        <EmptyReportState>Ningún producto está por debajo del umbral.</EmptyReportState>
      ) : (
        <>
          <TableLoadingArea loading={loading} rowCount={rows.length}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <SelectionCheckbox selection={selection} label="Seleccionar los productos de esta página" />
                  </TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && rows.length === 0 && (
                  <TableSkeletonRows rows={dash.lowStockPageSize}>
                    <SkeletonCell variant="checkbox" />
                    <SkeletonCell className="w-40" />
                    <SkeletonCell />
                    <SkeletonCell variant="badge" align="right" className="w-10" />
                  </TableSkeletonRows>
                )}
                {rows.map((item) => (
                  <TableRow key={item.product_variation_id}>
                    <TableCell>
                      <SelectionCheckbox
                        selection={selection}
                        rowKeys={[item.product_variation_id]}
                        label={`Seleccionar ${item.product_title}`}
                      />
                    </TableCell>
                    <TableCell className="text-sm font-medium">{item.product_title}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{item.sku ?? '—'}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant="warning">{formatNumber(item.stock)}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableLoadingArea>
          {totalPages > 1 && (
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Pág {dash.lowStockPage} de {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  disabled={dash.lowStockPage === 1}
                  onClick={() => dash.setLowStockPage(dash.lowStockPage - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={dash.lowStockPage === totalPages}
                  onClick={() => dash.setLowStockPage(dash.lowStockPage + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
      <DeselectConfirmDialog {...selection.dialogProps} />
    </ReportCard>
  );
}
