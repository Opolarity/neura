import {
  SkeletonBlock,
  SkeletonCard,
  SkeletonField,
  SkeletonToggle,
} from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras llega el material: las mismas tarjetas de la ficha
 * (dos columnas, como MaterialForm) con los campos en gris, en vez de un
 * «Cargando…» que tape la página. La cabecera y los botones los pinta la página.
 */
export default function MaterialDetailSkeleton() {
  return (
    <div className="flex flex-col gap-5 lg:flex-row">
      <div className="min-w-0 flex-1 space-y-6">
        <SkeletonCard title="Datos generales">
          <SkeletonField />
          <SkeletonField />
          <SkeletonField />
        </SkeletonCard>

        <SkeletonCard title="Atributos">
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-2/3" />
          <div className="grid gap-3 sm:grid-cols-2">
            <SkeletonField />
            <SkeletonField />
          </div>
        </SkeletonCard>

        <SkeletonCard title="Inventario">
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-4 w-32" />
            <SkeletonBlock className="h-10 w-[200px]" />
          </div>
          <SkeletonBlock className="h-24 w-full" />
        </SkeletonCard>
      </div>

      <div className="w-full shrink-0 space-y-5 lg:w-80">
        <SkeletonCard title="Clase de material">
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonToggle key={i} variant="checkbox" />
          ))}
        </SkeletonCard>

        <SkeletonCard title="Unidad de medida">
          <SkeletonBlock className="h-10 w-full" />
        </SkeletonCard>

        <SkeletonCard title="Imágenes">
          <SkeletonBlock className="h-10 w-full" />
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 3 }, (_, i) => (
              <SkeletonBlock key={i} className="aspect-square h-auto w-full" />
            ))}
          </div>
        </SkeletonCard>
      </div>
    </div>
  );
}
