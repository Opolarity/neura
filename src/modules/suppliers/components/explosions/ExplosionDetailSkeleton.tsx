import { Card, CardContent } from "@/components/ui/card";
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
 * Lo que se ve mientras llega la receta: la tarjeta de datos (código de
 * modelo, producto y procesos) en gris y los materiales con la cabecera de su
 * tabla, en vez de un «Cargando…» que tape la página. La cabecera (volver,
 * título y botones) la pinta la página.
 */
export default function ExplosionDetailSkeleton() {
  return (
    <>
      <Card aria-busy="true">
        <CardContent className="pt-6 grid gap-4 sm:grid-cols-2" aria-hidden="true">
          <SkeletonField />
          {/* Producto: el recuadro con el nombre y sus variaciones. */}
          <SkeletonField className="sm:col-span-2" inputClassName="h-24" />
          {/* Procesos: el resumen de la ruta. */}
          <SkeletonField className="sm:col-span-2" inputClassName="h-12" />
        </CardContent>
      </Card>

      <Card aria-busy="true">
        <CardContent className="pt-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Materiales por producto</h2>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Material</TableHead>
                  <TableHead className="w-32">Clase</TableHead>
                  <TableHead className="w-36 text-right">Consumo unitario</TableHead>
                  <TableHead className="w-20">UM</TableHead>
                  <TableHead className="w-32 text-right">Costo unit.</TableHead>
                  <TableHead className="w-32 text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableSkeletonRows rows={4}>
                  <SkeletonCell className="w-48" />
                  <SkeletonCell className="w-20" />
                  <SkeletonCell align="right" className="w-12" />
                  <SkeletonCell className="w-10" />
                  <SkeletonCell align="right" className="w-14" />
                  <SkeletonCell align="right" className="w-14" />
                </TableSkeletonRows>
              </TableBody>
            </Table>
            <div className="flex justify-end">
              <SkeletonBlock className="h-5 w-40" />
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
