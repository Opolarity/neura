import { SkeletonBlock, SkeletonCard, SkeletonField, SkeletonToggle } from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras llegan el catálogo de permisos y el rol a editar: las
 * mismas Cards con sus títulos y su contenido en gris, en la misma grilla.
 * La cabecera la pinta la página.
 */
export default function RoleFormSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <SkeletonCard title="Información del Rol">
          <SkeletonField />
          <SkeletonToggle variant="checkbox" />
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-2/3" />
        </SkeletonCard>

        <SkeletonCard title="Permisos">
          <div className="space-y-3">
            <SkeletonBlock className="h-10 w-full" />
            {/* El selector: módulos a la izquierda, sus pantallas a la derecha. */}
            <div className="grid overflow-hidden rounded-md border md:h-[37rem] md:grid-cols-[13rem_minmax(0,1fr)]">
              <div className="flex gap-1 border-b p-2 md:flex-col md:border-b-0 md:border-r">
                {Array.from({ length: 8 }, (_, i) => (
                  <SkeletonBlock key={i} className="h-8 w-full" />
                ))}
              </div>
              <div className="space-y-4 p-4">
                <SkeletonBlock className="h-5 w-40" />
                {Array.from({ length: 5 }, (_, i) => (
                  <div key={i} className="space-y-2 border-t pt-3 first:border-t-0">
                    <SkeletonBlock className="h-4 w-48" />
                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                      <SkeletonToggle variant="checkbox" />
                      <SkeletonToggle variant="checkbox" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <SkeletonBlock className="h-4 w-80" />
        </SkeletonCard>
      </div>

      <div className="space-y-6">
        <SkeletonCard title="Resumen">
          <div className="space-y-2">
            <SkeletonBlock className="h-4 w-40" />
            <SkeletonBlock className="h-8 w-10" />
          </div>
          <div className="space-y-2">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-4 w-20" />
          </div>
        </SkeletonCard>
        <div className="flex flex-col gap-2" aria-hidden="true">
          <SkeletonBlock className="h-10 w-full" />
          <SkeletonBlock className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}
