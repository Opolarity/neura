import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SkeletonBlock, SkeletonField } from "@/shared/components/page-skeleton";
import { BUSINESS_SECTIONS } from "../../types/BusinessParameters.types";

/**
 * Lo que se ve mientras llegan los parámetros: la Card de la pestaña con su
 * título y descripción reales y sus campos en gris, con la misma grilla.
 * La cabecera y las pestañas las pinta la página, de verdad.
 */
export default function BusinessParametersSkeleton({ sectionId }: { sectionId: string }) {
    const section = BUSINESS_SECTIONS.find((s) => s.id === sectionId);

    if (!section) {
        // Pestaña Avanzado: una tabla nombre/valor.
        return (
            <Card aria-busy="true">
                <CardHeader>
                    <CardTitle>Parámetros avanzados</CardTitle>
                    <CardDescription>
                        Todos los parámetros del sistema en formato nombre/valor. Modifícalos solo si sabes
                        cómo los usa el sistema.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4" aria-hidden="true">
                    {Array.from({ length: 6 }, (_, i) => (
                        <div key={i} className="flex items-center gap-4">
                            <SkeletonBlock className="h-10 w-1/3" />
                            <SkeletonBlock className="h-10 flex-1" />
                            <SkeletonBlock className="h-10 w-10" />
                        </div>
                    ))}
                    <SkeletonBlock className="h-9 w-40" />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card aria-busy="true">
            <CardHeader>
                <CardTitle>{section.title}</CardTitle>
                <CardDescription>{section.description}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2" aria-hidden="true">
                {section.fields.map((field) => {
                    if (field.control === "boolean") {
                        return (
                            <div key={field.key} className="flex items-start justify-between gap-6">
                                <SkeletonBlock className="h-4 w-40" />
                                <SkeletonBlock className="h-6 w-11 rounded-full" />
                            </div>
                        );
                    }
                    if (field.control === "image") {
                        return (
                            <div key={field.key} className="space-y-2 md:col-span-2">
                                <SkeletonBlock className="h-4 w-28" />
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                                    <SkeletonBlock className="h-20 w-[200px]" />
                                    <div className="flex-1 space-y-2">
                                        <SkeletonBlock className="h-10 w-full" />
                                        <SkeletonBlock className="h-9 w-32" />
                                    </div>
                                </div>
                            </div>
                        );
                    }
                    if (field.control === "textarea") {
                        return <SkeletonField key={field.key} className="md:col-span-2" inputClassName="h-24" />;
                    }
                    return <SkeletonField key={field.key} />;
                })}
            </CardContent>
        </Card>
    );
}
