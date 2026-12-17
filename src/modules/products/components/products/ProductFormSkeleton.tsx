import {
  SkeletonBlock,
  SkeletonCard,
  SkeletonField,
  SkeletonToggle,
} from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras llega el producto a editar: las mismas Cards con sus
 * títulos y los campos en gris, en vez de un «Cargando…» que tape la página.
 * La cabecera (volver, título y botones) la pinta la página, de verdad.
 */
export default function ProductFormSkeleton({ hideBrands }: { hideBrands: boolean }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 space-y-6 min-w-0">
        <SkeletonCard title="Datos generales">
          <SkeletonField />
          <SkeletonField inputClassName="h-[240px]" />
          <SkeletonField />
          <SkeletonField inputClassName="h-[240px]" />
          <SkeletonField />
          <SkeletonToggle />
        </SkeletonCard>

        {/* El título depende de si el producto es variable: todavía no se sabe. */}
        <SkeletonCard title={<SkeletonBlock className="h-6 w-48" />}>
          <SkeletonBlock className="h-10 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
          </div>
        </SkeletonCard>
      </div>

      <div className="lg:col-span-4 space-y-6">
        <SkeletonCard title="Canales de venta">
          <SkeletonToggle />
          <SkeletonToggle />
          <SkeletonToggle />
          <SkeletonField />
        </SkeletonCard>
        <SkeletonCard title="Galería general">
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 3 }, (_, i) => (
              <SkeletonBlock key={i} className="aspect-square h-auto w-full" />
            ))}
          </div>
        </SkeletonCard>
        <SkeletonCard title="Categorías">
          {Array.from({ length: 5 }, (_, i) => (
            <SkeletonToggle key={i} variant="checkbox" />
          ))}
        </SkeletonCard>
        <SkeletonCard title="Etiquetas">
          <SkeletonBlock className="h-10 w-full" />
        </SkeletonCard>
        {!hideBrands && (
          <SkeletonCard title="Marcas">
            {Array.from({ length: 3 }, (_, i) => (
              <SkeletonToggle key={i} variant="checkbox" />
            ))}
          </SkeletonCard>
        )}
      </div>
    </div>
  );
}
