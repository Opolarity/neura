import { SkeletonBlock, SkeletonCard, SkeletonField } from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras llegan las opciones del formulario de almacén: la
 * misma Card con su título y los campos en gris. La cabecera la pinta la página.
 */
export default function WarehouseFormSkeleton() {
    return (
        <SkeletonCard title="Crear Almacén">
            <SkeletonField />
            <div className="grid grid-cols-2 gap-4">
                <SkeletonField />
                <SkeletonField />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <SkeletonField />
                <SkeletonField />
            </div>
            <SkeletonField />
            <SkeletonField />
            <div className="flex justify-end gap-2 pt-4">
                <SkeletonBlock className="h-10 w-24" />
                <SkeletonBlock className="h-10 w-36" />
            </div>
        </SkeletonCard>
    );
}
