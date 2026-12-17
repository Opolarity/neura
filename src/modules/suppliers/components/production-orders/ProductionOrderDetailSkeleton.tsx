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

/**
 * Lo que se ve mientras llega la orden de producción: la tarjeta de datos con
 * sus campos en gris, los ítems con la cabecera de su tabla y la ruta de la
 * orden, en vez de un «Cargando…» que tape la página. La cabecera (volver,
 * código y estado) la pinta la página.
 */
export default function ProductionOrderDetailSkeleton() {
  return (
    <>
      <Card aria-busy="true">
        <CardContent className="pt-6 grid gap-4 sm:grid-cols-2" aria-hidden="true">
          {/* Nombre, clase, emisión, entrega comprometida, término y notas. */}
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonField key={i} />
          ))}
        </CardContent>
      </Card>

      <Card aria-busy="true">
        <CardContent className="pt-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Ítems</h2>
              <SkeletonBlock className="h-10 w-32" />
            </div>
            <div className="max-h-[55vh] overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-56">Producto</TableHead>
                    <TableHead className="w-40">Categoría</TableHead>
                    <TableHead className="w-40">Etiqueta</TableHead>
                    <TableHead className="w-28 text-right">Cantidad</TableHead>
                    <TableHead className="w-72">Explosión</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableSkeletonRows rows={3}>
                    <SkeletonCell className="h-10 w-full" />
                    <SkeletonCell className="h-10 w-full" />
                    <SkeletonCell className="h-10 w-full" />
                    <SkeletonCell align="right" className="h-10 w-20" />
                    <SkeletonCell className="h-10 w-full" />
                    <SkeletonCell variant="actions" count={1} />
                  </TableSkeletonRows>
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* La ruta no sale en las consignaciones: todavía no se sabe si lo es,
          y casi todas las órdenes son de producción. */}
      <Card aria-busy="true">
        <CardHeader className="!p-4">
          <CardTitle className="text-lg">Ruta de la orden</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 !p-4" aria-hidden="true">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex gap-4">
              <div className="w-48 shrink-0 space-y-2">
                <SkeletonBlock className="h-4 w-28" />
                <SkeletonBlock className="h-3 w-20" />
              </div>
              <SkeletonBlock className="h-16 flex-1" />
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}
