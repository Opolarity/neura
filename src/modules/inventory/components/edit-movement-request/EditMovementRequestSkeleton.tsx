import { MessageSquare } from "lucide-react";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonBlock, SkeletonField } from "@/shared/components/page-skeleton";
import { SkeletonCell, TableSkeletonRows } from "@/shared/components/table-loading";
import MovementSummarySkeleton from "../create-movement-request/MovementSummarySkeleton";

/**
 * Lo que se ve mientras llega la solicitud a editar: la tarjeta con los datos
 * en gris, la tabla de productos con su cabecera y filas grises, y el historial
 * con su formulario, en vez de un «Cargando…» que tape la página.
 */
export default function EditMovementRequestSkeleton() {
  return (
    <MovementSummarySkeleton withReason={false}>
      {/* Los almacenes de las columnas salen de la solicitud: todavía no se saben. */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Producto</TableHead>
            <TableHead className="text-center">Variación</TableHead>
            <TableHead className="text-center">Inventario</TableHead>
            <TableHead className="text-center">Cantidad solicitar</TableHead>
            <TableHead className="text-center">Inventario</TableHead>
            <TableHead className="text-center w-[60px]">Acción</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableSkeletonRows rows={3}>
            <SkeletonCell className="w-40" />
            <SkeletonCell align="center" />
            <SkeletonCell align="center" className="w-12" />
            <SkeletonCell align="center" className="h-9 w-20" />
            <SkeletonCell align="center" className="w-12" />
            <SkeletonCell variant="actions" count={1} align="center" />
          </TableSkeletonRows>
        </TableBody>
      </Table>

      <div className="flex flex-col md:flex-row gap-4 items-start">
        <div className="flex-1 min-w-0 rounded-lg border border-border bg-muted/20 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Historial de la solicitud
          </h3>
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="rounded-lg border border-border p-4 space-y-2" aria-hidden="true">
              <div className="flex items-center justify-between">
                <SkeletonBlock className="h-4 w-32" />
                <SkeletonBlock className="h-3 w-24" />
              </div>
              <SkeletonBlock className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
        {/* El formulario solo sale si la solicitud se puede editar: todavía no se sabe. */}
        <div className="flex-1 min-w-0 rounded-lg border border-border bg-muted/20 p-4 space-y-3" aria-hidden="true">
          <SkeletonBlock className="h-4 w-40" />
          <SkeletonField />
          <SkeletonField inputClassName="h-[60px]" />
          <SkeletonBlock className="h-9 w-24" />
        </div>
      </div>
    </MovementSummarySkeleton>
  );
}
