import { Card } from "@/components/ui/card";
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
 * Lo que se ve mientras llegan las ubicaciones o el método a editar: la misma
 * Card con los campos en gris y la tabla de zonas con su cabecera real, en vez
 * de un «Cargando…» que tape la página. La cabecera la pinta la página.
 */
export default function CreateShippingSkeleton() {
  return (
    <Card className="flex flex-col gap-4 p-6" aria-busy="true">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-hidden="true">
        <SkeletonField />
        <SkeletonField />
        <SkeletonField />
      </div>

      <div className="flex flex-row items-center justify-between gap-2" aria-hidden="true">
        <SkeletonBlock className="h-4 w-40" />
        <SkeletonBlock className="ml-auto h-10 w-32" />
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-[160px]">Nombre</TableHead>
            <TableHead className="min-w-[140px]">País</TableHead>
            <TableHead className="min-w-[160px]">Estado</TableHead>
            <TableHead className="min-w-[160px]">Ciudad</TableHead>
            <TableHead className="min-w-[200px]">Distrito</TableHead>
            <TableHead className="w-[120px]">Costo</TableHead>
            <TableHead>Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableSkeletonRows rows={3}>
            <SkeletonCell className="h-10 w-full" />
            <SkeletonCell className="h-10 w-full" />
            <SkeletonCell className="h-10 w-full" />
            <SkeletonCell className="h-10 w-full" />
            <SkeletonCell className="h-10 w-full" />
            <SkeletonCell className="h-10 w-full" />
            <SkeletonCell variant="actions" count={1} />
          </TableSkeletonRows>
        </TableBody>
      </Table>
    </Card>
  );
}
