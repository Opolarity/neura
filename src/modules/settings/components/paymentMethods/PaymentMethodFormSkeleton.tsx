import { SkeletonBlock, SkeletonCard, SkeletonField } from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras llegan las cuentas de negocio: la misma Card con su
 * título y los campos en gris. La cabecera la pinta la página.
 */
export default function PaymentMethodFormSkeleton() {
    return (
        <SkeletonCard title="Información General">
            <div className="space-y-6">
                <SkeletonField />
                <SkeletonField />
                <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-2">
                        <SkeletonBlock className="h-4 w-16" />
                        <SkeletonBlock className="h-4 w-20" />
                    </div>
                    <SkeletonBlock className="h-6 w-11 rounded-full" />
                </div>
                <div className="flex justify-end gap-4">
                    <SkeletonBlock className="h-10 w-24" />
                    <SkeletonBlock className="h-10 w-24" />
                </div>
            </div>
        </SkeletonCard>
    );
}
