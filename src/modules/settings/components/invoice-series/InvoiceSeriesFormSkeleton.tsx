import { SkeletonBlock, SkeletonCard, SkeletonField } from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras llega la serie a editar: la misma Card con su título,
 * los campos en gris y los botones de abajo. La cabecera la pinta la página.
 */
export default function InvoiceSeriesFormSkeleton() {
  return (
    <div className="space-y-6">
      <SkeletonCard title="Datos de la Serie">
        <div className="grid grid-cols-2 gap-4">
          <SkeletonField />
          <SkeletonField />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <SkeletonField />
          <SkeletonField />
        </div>
        <SkeletonField />
      </SkeletonCard>
      <div className="flex justify-end gap-2" aria-hidden="true">
        <SkeletonBlock className="h-10 w-24" />
        <SkeletonBlock className="h-10 w-28" />
      </div>
    </div>
  );
}
