import { SkeletonBlock, SkeletonCard, SkeletonField, SkeletonToggle } from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras llegan las opciones del canal de venta: las mismas
 * Cards con sus títulos y los campos en gris, en la misma grilla. La cabecera
 * la pinta la página.
 */
export default function OrderChannelTypeFormSkeleton() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
                <SkeletonCard title="Información General">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <SkeletonField />
                        <SkeletonField />
                        <SkeletonField />
                        <SkeletonField />
                    </div>
                    <SkeletonToggle />
                    <div className="space-y-2">
                        <SkeletonBlock className="h-4 w-24" />
                        <div className="space-y-3 rounded-md border p-3">
                            {Array.from({ length: 3 }, (_, i) => (
                                <SkeletonToggle key={i} variant="checkbox" />
                            ))}
                        </div>
                    </div>
                </SkeletonCard>

                <SkeletonCard title="Métodos de Pago">
                    {Array.from({ length: 5 }, (_, i) => (
                        <SkeletonToggle key={i} variant="checkbox" />
                    ))}
                    <SkeletonBlock className="h-4 w-72" />
                </SkeletonCard>
            </div>

            <div className="space-y-6">
                <SkeletonCard title="Resumen">
                    <div className="space-y-2">
                        <SkeletonBlock className="h-4 w-48" />
                        <SkeletonBlock className="h-8 w-10" />
                    </div>
                    <div className="space-y-2">
                        <SkeletonBlock className="h-4 w-44" />
                        <SkeletonBlock className="h-8 w-10" />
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
