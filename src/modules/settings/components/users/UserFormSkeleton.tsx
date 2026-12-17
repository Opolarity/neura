import { SkeletonBlock, SkeletonCard, SkeletonField } from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras llegan las opciones y el usuario a editar: las mismas
 * Cards con sus títulos y los campos en gris, en la misma grilla. La cabecera
 * la pinta la página.
 */
export default function UserFormSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-3">
        <SkeletonCard title="Identificación">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkeletonField />
            <SkeletonField />
          </div>
        </SkeletonCard>

        <SkeletonCard title="Información Personal">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <SkeletonField key={i} />
            ))}
          </div>
        </SkeletonCard>

        <SkeletonCard title="Configuración de Cuenta">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <SkeletonField key={i} />
            ))}
          </div>
          <SkeletonField className="pt-2" />
        </SkeletonCard>

        <SkeletonCard title="Información de Ubicación">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <SkeletonField key={i} />
            ))}
            <SkeletonField className="md:col-span-2" />
            <SkeletonField className="md:col-span-2" />
          </div>
        </SkeletonCard>
      </div>

      <div className="lg:col-span-1 space-y-6">
        <SkeletonCard title="Asignación">
          <SkeletonField />
          <SkeletonField />
        </SkeletonCard>
        <div className="flex justify-end gap-4 mt-6" aria-hidden="true">
          <SkeletonBlock className="h-10 w-24" />
          <SkeletonBlock className="h-10 w-40" />
        </div>
      </div>
    </div>
  );
}
