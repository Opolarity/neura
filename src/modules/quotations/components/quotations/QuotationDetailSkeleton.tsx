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
  /** Filas de la tabla de líneas: el tamaño de página de las líneas. */
  rows: number;
}

/**
 * Lo que se ve mientras llega la cotización: la Card de información con sus
 * campos en gris, la barra de pagos y una Card de líneas con la cabecera real
 * de la tabla, en vez de un spinner que tape la página. La cabecera (volver y
 * título) la pinta la página.
 */
export default function QuotationDetailSkeleton({ viewOnly, rows }: QuotationDetailSkeletonProps) {
  return (
    <>
      <Card aria-busy="true">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Información General</CardTitle>
            <div className="flex items-center gap-2" aria-hidden="true">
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
            <SkeletonField className="sm:col-span-2 lg:col-span-3" inputClassName="h-20" />
          </div>
        </CardContent>
      </Card>

      {/* Lo de toda la cotización: los totales de pago y, al editar, sus botones. */}
      <div className="flex flex-wrap items-center justify-between gap-3" aria-hidden="true">
        <SkeletonBlock className="h-5 w-72" />
        {!viewOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <SkeletonBlock className="h-9 w-36" />
            <SkeletonBlock className="h-9 w-40" />
          </div>
        )}
      </div>

      {/* Una Card de líneas: si son materiales o servicios todavía no se sabe. */}
      <Card aria-busy="true">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3" aria-hidden="true">
            <SkeletonBlock className="h-6 w-28" />
            <SkeletonBlock className="h-9 w-40" />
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
              {/* Las mismas celdas que la primera carga de la tabla real. */}
              <TableSkeletonRows rows={rows}>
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
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
