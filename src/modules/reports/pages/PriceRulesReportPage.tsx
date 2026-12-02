import { Suspense, useState } from 'react';
import { lazyWithReload } from '@/lib/staleChunkReload';
import { useQuery } from '@tanstack/react-query';
import { Download, Loader2 } from 'lucide-react';
import { toast } from '@/shared/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { useReportsFilters } from '../context/ReportsFiltersContext';
import {
  priceRulesReportService,
  priceRulePerformanceService,
  filterOptionsService,
} from '../services/reports.service';
import { defaultSituationIds, isSameIdSet } from '../types/reports.types';
import { TabSkeleton } from '../components/shared/TabSkeleton';
import { ReportsFilterBar } from '../components/shared/ReportsFilterBar';
import { OrderSituationFilter } from '../components/shared/OrderSituationFilter';
import { OrderScopeFilters } from '../components/shared/OrderScopeFilters';
import { generatePriceRulesReportExcel } from '../utils/generatePriceRulesReportExcel';
import { toastError } from '@/shared/utils/toastError';
import { ReportGuideSheet } from '../components/shared/ReportGuideSheet';
import { priceRulesGuide } from '../guides/reportGuides';

const PriceRulesDashboard = lazyWithReload(() =>
  import('../components/price-rules/PriceRulesDashboard').then((m) => ({ default: m.PriceRulesDashboard })),
);
const PriceRulePerformance = lazyWithReload(() =>
  import('../components/price-rules/PriceRulePerformance').then((m) => ({ default: m.PriceRulePerformance })),
);

export default function PriceRulesReportPage() {
  const { filters, draft, setDraft, applyImmediate } = useReportsFilters();
  const [isExporting, setIsExporting] = useState(false);

  const situations = useQuery({
    queryKey: ['filter_order_situations'],
    queryFn: filterOptionsService.getOrderSituations,
    staleTime: 1000 * 60 * 60,
  });

  const situationIsDefault =
    draft.situationIds === null ||
    isSameIdSet(draft.situationIds, defaultSituationIds(situations.data ?? []));

  const extraActiveCount =
    [
      draft.branchIds,
      draft.saleTypeIds,
      draft.countryId,
      draft.stateId,
      draft.cityId,
      draft.neighborhoodId,
      draft.paymentMethodIds,
      draft.priceListCodes,
    ].filter((v) => v !== null && v !== undefined).length + (situationIsDefault ? 0 : 1);

  function handleClearExtra() {
    applyImmediate({
      ...draft,
      branchIds: null,
      saleTypeIds: null,
      countryId: null,
      stateId: null,
      cityId: null,
      neighborhoodId: null,
      paymentMethodIds: null,
      priceListCodes: null,
      situationIds: null,
    });
  }

  // Mismo patrón que Ventas, Productos, Clientes y Stock: botón directo con los
  // filtros ya aplicados, sin diálogo. Sale del mismo SP que pinta la pantalla,
  // así que el archivo no puede desalinearse de lo que se ve.
  async function handleDownload() {
    if (!filters.startDate || !filters.endDate) {
      toast({ title: 'Elegí un rango de fechas en los filtros antes de exportar', variant: 'warning' });
      return;
    }

    setIsExporting(true);
    try {
      // T-1158: el desempeño por regla va completo (todas las reglas, hasta 5000
      // productos), sin la selección de reglas de la pantalla.
      const [report, performance] = await Promise.all([
        priceRulesReportService.getReport(filters),
        priceRulePerformanceService.get(filters, null, 5000),
      ]);
      if (report.table.length === 0) {
        toast({ title: 'No hay reglas para el rango seleccionado', variant: 'warning' });
        return;
      }
      generatePriceRulesReportExcel(report.table, report.other, filters.startDate, filters.endDate, performance);
      toast({ title: `Reporte exportado: ${report.table.length} reglas`, variant: 'success' });
    } catch (error) {
      toastError(error, 'Error al generar el reporte. Inténtalo de nuevo.');
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">Reportes de regla de precios</h1>
        <ReportGuideSheet guide={priceRulesGuide} />
      </div>
      <ReportsFilterBar
        // Hasta acá la pestaña solo tenía el rango de fechas. El estado de
        // pedido lleva el default de Ventas (todo menos cancelado y
        // reembolsado): sin él la pantalla contaba como uso de una regla los
        // descuentos de pedidos que después se cancelaron.
        extraFields={
          <>
            <OrderSituationFilter
              value={draft.situationIds}
              onChange={(ids) => setDraft({ situationIds: ids })}
              defaultIds={defaultSituationIds}
            />
            <OrderScopeFilters />
          </>
        }
        extraActiveCount={extraActiveCount}
        onClearExtra={handleClearExtra}
        exportSlot={
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            disabled={isExporting}
            className="gap-1.5"
          >
            {isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            {isExporting ? 'Generando...' : 'Descargar'}
          </Button>
        }
        footNote={
          <>
            Una <strong className="font-medium text-foreground">aplicación</strong> es un descuento
            de regla dentro de un pedido, acreditado a la regla vigente ese día.{' '}
            <strong className="font-medium text-foreground">Venta de los pedidos</strong> es el
            total de los pedidos donde aplicó la regla (todo el pedido); un pedido con dos reglas
            suma en las dos filas, pero{' '}
            <strong className="font-medium text-foreground">Venta con regla</strong> lo cuenta una
            vez y es el total vendido. <strong className="font-medium text-foreground">Otros descuentos</strong> junta lo
            que no sale de una regla (manual, por producto, recargo de Mercado Pago).{' '}
            <strong className="font-medium text-foreground">Reglas activas</strong> es el catálogo
            de hoy y no cambia con el rango. En{' '}
            <strong className="font-medium text-foreground">Desempeño por regla</strong>,{' '}
            <strong className="font-medium text-foreground">Venta de la promoción</strong> es solo lo
            que pagaron las unidades que tomó cada regla; sumada entre reglas no es el total vendido.
            Esa sección cuenta solo ventas creadas desde que se implementó el registro por regla.
          </>
        }
      />
      <Suspense fallback={<TabSkeleton />}>
        <PriceRulesDashboard filters={filters} />
        <PriceRulePerformance filters={filters} />
      </Suspense>
    </div>
  );
}
