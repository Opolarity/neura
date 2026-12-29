import type { ReactNode } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { SkeletonBlock, SkeletonField, SkeletonToggle } from "@/shared/components/page-skeleton";
import { OptionalBadge } from "./OptionalBadge";

// La misma Card que `FormSection` de la página: título real, contenido en gris.
const SectionSkeleton = ({
  title,
  optional = false,
  children,
}: {
  title: string;
  optional?: boolean;
  children: ReactNode;
}) => (
  <Card aria-busy="true">
    <CardHeader>
      <h2 className="flex items-center gap-2 text-base font-semibold">
        {title}
        {optional && <OptionalBadge />}
      </h2>
    </CardHeader>
    <CardContent className="space-y-4" aria-hidden="true">
      {children}
    </CardContent>
  </Card>
);

/**
 * Lo que se ve mientras llega la regla a editar: las mismas secciones con sus
 * títulos y los campos en gris, en vez de un spinner que tape la página.
 * La cabecera y los botones de abajo los pinta la página, de verdad.
 */
export default function PriceRuleFormSkeleton() {
  return (
    <>
      <SectionSkeleton title="Promoción">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonField />
          <SkeletonField />
        </div>
        <div className="space-y-2">
          <SkeletonBlock className="h-4 w-28" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SkeletonBlock className="h-[74px] w-full rounded-lg" />
            <SkeletonBlock className="h-[74px] w-full rounded-lg" />
          </div>
        </div>
      </SectionSkeleton>

      <SectionSkeleton title="Bot de WhatsApp" optional>
        <SkeletonBlock className="h-20 w-full" />
        <SkeletonField />
      </SectionSkeleton>

      <SectionSkeleton title="Descuento">
        <SkeletonBlock className="h-24 w-full rounded-lg" />
        <SkeletonBlock className="h-9 w-44" />
      </SectionSkeleton>

      <SectionSkeleton title="Condiciones" optional>
        <SkeletonBlock className="h-4 w-64" />
        <SkeletonBlock className="h-10 w-40" />
      </SectionSkeleton>

      <SectionSkeleton title="Vigencia">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonField />
          <SkeletonField />
        </div>
        <div className="rounded-lg border p-3">
          <SkeletonToggle />
        </div>
      </SectionSkeleton>

      {/* Las opciones avanzadas abren plegadas: solo su cabecera, de verdad. */}
      <Card aria-busy="true">
        <div className="flex w-full items-center gap-3 p-6">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <SlidersHorizontal className="h-4 w-4" />
          </span>
          <span className="flex-1">
            <span className="block text-base font-semibold">Opciones avanzadas</span>
            <span className="block text-sm text-muted-foreground">
              Exclusiones, combinación con otras promociones, franquiciados,
              lista de precios y descripción.
            </span>
          </span>
          <ChevronDown className="h-5 w-5 text-muted-foreground" />
        </div>
      </Card>
    </>
  );
}
