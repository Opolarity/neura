import { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { SkeletonField } from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras llegan el usuario y los almacenes de una solicitud o un
 * envío de inventario: la misma tarjeta, con sus filas de dos campos en gris,
 * en vez de un «Cargando…» que tape la página. La cabecera la pinta la página.
 *
 * `withReason` pinta el motivo (solo al crear) y `children` lo que va debajo
 * dentro de la misma tarjeta (la tabla y el historial, al editar).
 */
export default function MovementSummarySkeleton({
  withReason = true,
  children,
}: {
  withReason?: boolean;
  children?: ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-4 p-6" aria-busy="true">
      <div className="flex flex-col gap-4" aria-hidden="true">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex flex-row gap-2">
            <SkeletonField className="flex-1" />
            <SkeletonField className="flex-1" />
          </div>
        ))}
        {withReason && <SkeletonField inputClassName="h-[60px]" />}
      </div>
      {children}
    </Card>
  );
}
