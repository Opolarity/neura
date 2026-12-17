import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonBlock, SkeletonField } from "@/shared/components/page-skeleton";
import { SkeletonCell, TableSkeletonRows } from "@/shared/components/table-loading";

interface QuotationDetailSkeletonProps {
  viewOnly: boolean;
  /** Filas de la tabla de líneas: el tamaño de página elegido. */
  rows: number;
}

/**
 * Lo que se ve mientras llega la cotización: la Card de información con sus
 * campos en gris y la de líneas con la cabecera real de la tabla, en vez de un
 * spinner que tape la página. La cabecera (volver y título) la pinta la página.
 */
export default function QuotationDetailSkeleton({ viewOnly, rows }: QuotationDetailSkeletonProps) {
  return (
    <>
      <Card aria-busy="true">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Información General</CardTitle>
            <div className="flex items-center gap-2" aria-hidden="true">
              <SkeletonBlock className="h-9 w-44" />
              <SkeletonBlock className="h-9 w-28" />
            </div>
          </div>
        </CardHeader>
        <CardContent aria-hidden="true">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
            <SkeletonField className="sm:col-span-2 lg:col-span-3" />
            <SkeletonField />
            <SkeletonField className="sm:col-span-2" />
            <SkeletonField className="sm:col-span-2 lg:col-span-3" inputClassName="h-20" />
          </div>
        </CardContent>
      </Card>

      {/* Líneas: las pestañas y los botones en gris, la tabla con su cabecera. */}
      <Card aria-busy="true">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3" aria-hidden="true">
            <SkeletonBlock className="h-10 w-72" />
            <div className="flex flex-wrap items-center gap-2">
              <SkeletonBlock className="h-9 w-40" />
              {!viewOnly && <SkeletonBlock className="h-9 w-36" />}
              {!viewOnly && <SkeletonBlock className="h-9 w-40" />}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="flex items-center gap-3 px-4 py-2" aria-hidden="true">
            <SkeletonBlock className="h-10 w-64" />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                {!viewOnly && <TableHead className="w-10" />}
                <TableHead>#</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead className="text-right">Cantidad</TableHead>
                <TableHead className="text-right">Cantidad mala</TableHead>
                <TableHead>Unidad</TableHead>
                <TableHead>Situación</TableHead>
                <TableHead className="text-right">Precio uni.</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Pagado</TableHead>
                <TableHead className="text-right">Pendiente</TableHead>
                <TableHead>IGV</TableHead>
                <TableHead className="text-center">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* Las mismas celdas que la primera carga de la tabla real. */}
              <TableSkeletonRows rows={rows}>
                {!viewOnly && <SkeletonCell variant="checkbox" />}
                <SkeletonCell className="w-10" />
                <SkeletonCell className="w-40" />
                <SkeletonCell align="right" className="w-10" />
                <SkeletonCell align="right" className="w-10" />
                <SkeletonCell />
                <SkeletonCell variant="badge" />
                <SkeletonCell align="right" className="w-16" />
                <SkeletonCell align="right" className="w-16" />
                <SkeletonCell align="right" className="w-16" />
                <SkeletonCell align="right" className="w-16" />
                <SkeletonCell variant="badge" />
                <SkeletonCell variant="actions" count={2} align="center" />
              </TableSkeletonRows>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
