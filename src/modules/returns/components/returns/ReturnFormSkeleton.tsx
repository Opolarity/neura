import {
  SkeletonBlock,
  SkeletonCard,
  SkeletonField,
  SkeletonToggle,
} from "@/shared/components/page-skeleton";

interface ReturnFormSkeletonProps {
  /** Título de la primera Card: «Información Básica» al crear, «Información del Cliente» al editar. */
  infoTitle: string;
  /**
   * Al crear, el tipo se elige después en el modal: hasta entonces la Card de
   * productos es «Productos a Devolver». Al editar depende del tipo, que aún no llega.
   */
  productsTitle?: string;
  /** El del resumen: «Resumen de Devolución» o «Resumen de Cambio», según el tipo. */
  summaryTitle?: string;
}

/**
 * Lo que se ve mientras llegan los datos de una devolución o cambio: la misma
 * columna con sus Cards y la columna lateral, en gris, en vez de un «Cargando…»
 * que tape la página. La cabecera la pinta la página.
 */
export default function ReturnFormSkeleton({
  infoTitle,
  productsTitle,
  summaryTitle,
}: ReturnFormSkeletonProps) {
  return (
    <div className="flex flex-col gap-5 lg:flex-row">
      <div className="flex-1 min-w-0 space-y-6">
        <SkeletonCard title={infoTitle}>
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
          </div>
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
          </div>
          <SkeletonField inputClassName="h-20" />
          <div className="rounded-lg border p-4">
            <SkeletonToggle />
          </div>
        </SkeletonCard>

        <SkeletonCard title={productsTitle ?? <SkeletonBlock className="h-6 w-48" />}>
          {Array.from({ length: 3 }, (_, i) => (
            <SkeletonBlock key={i} className="h-10 w-full" />
          ))}
        </SkeletonCard>
      </div>

      {/* Columna lateral: el resumen. */}
      <div className="w-full shrink-0 space-y-5 lg:w-80">
        <SkeletonCard title={summaryTitle ?? <SkeletonBlock className="h-6 w-48" />}>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex justify-between">
              <SkeletonBlock className="h-4 w-32" />
              <SkeletonBlock className="h-4 w-16" />
            </div>
          ))}
        </SkeletonCard>
      </div>
    </div>
  );
}
