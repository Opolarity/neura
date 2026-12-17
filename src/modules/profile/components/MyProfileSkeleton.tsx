import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SkeletonCard, SkeletonField } from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras llega el perfil: las mismas Cards con sus títulos y
 * los campos en gris, y el botón de guardar deshabilitado. El título de la
 * página lo pinta la página, de verdad.
 */
export default function MyProfileSkeleton() {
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
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
          </div>
        </SkeletonCard>

        <SkeletonCard title="Configuración de Cuenta">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
          </div>
          <SkeletonField className="pt-2" />
        </SkeletonCard>

        <SkeletonCard title="Información de Ubicación">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
            <SkeletonField />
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

        <div className="flex justify-end gap-4 mt-6">
          <Button type="button" disabled>
            <Save className="mr-2 h-4 w-4" />
            Guardar cambios
          </Button>
        </div>
      </div>
    </div>
  );
}
