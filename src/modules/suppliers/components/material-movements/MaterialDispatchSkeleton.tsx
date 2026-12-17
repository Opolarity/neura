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

/** Una fila de la tarjeta: uno o dos campos, como en la pantalla real. */
const Row = ({ fields }: { fields: 1 | 2 }) => (
  <div className="flex flex-row gap-2">
    <SkeletonField className="flex-1" />
    {fields === 2 && <SkeletonField className="flex-1" />}
  </div>
);

/**
 * Lo que se ve mientras llegan el usuario y los almacenes del envío de
 * material: la misma tarjeta con sus campos en gris y la tabla de líneas con
 * su cabecera, en vez de un «Cargando…» que tape la página. La cabecera (título
 * y botones) la pinta la página.
 */
export default function MaterialDispatchSkeleton() {
  return (
    <Card className="flex flex-col gap-4 p-6" aria-busy="true">
      <div className="flex flex-col gap-4" aria-hidden="true">
        {/* Tipo, usuario, almacén y fecha (CMovementSummary). */}
        <Row fields={2} />
        <Row fields={2} />
        {/* Almacén de origen. */}
        <Row fields={1} />
        {/* Orden y cotización. */}
        <Row fields={2} />
        {/* Proveedor. */}
        <Row fields={1} />
        {/* Servicio y almacén del proveedor. */}
        <Row fields={2} />
        {/* Material y «Agregar». */}
        <div className="flex flex-row gap-2">
          <SkeletonField className="flex-1" />
          <div className="flex items-end">
            <SkeletonBlock className="h-10 w-28" />
          </div>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Material</TableHead>
              <TableHead>U/M</TableHead>
              <TableHead className="text-right">Necesita</TableHead>
              <TableHead className="text-right">Ya tiene el taller</TableHead>
              <TableHead className="text-right">Stock en origen</TableHead>
              <TableHead className="w-40 text-right">Cantidad a enviar</TableHead>
              <TableHead className="w-16" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableSkeletonRows rows={2}>
              <SkeletonCell className="w-40" />
              <SkeletonCell className="w-10" />
              <SkeletonCell align="right" className="w-12" />
              <SkeletonCell align="right" className="w-12" />
              <SkeletonCell align="right" className="w-12" />
              <SkeletonCell align="right" className="h-8 w-full" />
              <SkeletonCell variant="actions" count={1} />
            </TableSkeletonRows>
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
