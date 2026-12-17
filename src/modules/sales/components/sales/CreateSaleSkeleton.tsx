import type { ComponentType, ReactNode } from "react";
import { MessageSquare, Package, Receipt, User } from "lucide-react";
import { SkeletonBlock, SkeletonCard, SkeletonField } from "@/shared/components/page-skeleton";

// El título de las Cards de la venta: un ícono y el texto en `text-lg`.
const Heading = ({ icon: Icon, children }: { icon?: ComponentType<{ className?: string }>; children: ReactNode }) => (
  <span className="flex items-center gap-2 text-lg">
    {Icon && <Icon className="h-5 w-5" />}
    {children}
  </span>
);

// Dos campos lado a lado, como los pares de la Card de información.
const FieldPair = () => (
  <div className="grid grid-cols-2 gap-2">
    <SkeletonField />
    <SkeletonField />
  </div>
);

/**
 * Lo que se ve mientras llega la venta: el formulario y la columna lateral con
 * sus Cards y sus títulos, en gris, en vez de un spinner que tape la página.
 * La cabecera (volver, título y botones) la pinta la página, de verdad.
 */
export default function CreateSaleSkeleton() {
  return (
    <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
      <div className="min-w-0 space-y-6 xl:flex-1">
        <SkeletonCard title={<Heading icon={Package}>Productos</Heading>}>
          <div className="flex flex-wrap gap-3">
            <SkeletonBlock className="h-10 w-40" />
            <SkeletonBlock className="h-10 min-w-[12rem] flex-1" />
            <SkeletonBlock className="h-10 w-28" />
          </div>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex items-center gap-4">
              <SkeletonBlock className="h-12 w-12 rounded" />
              <div className="flex-1 space-y-2">
                <SkeletonBlock className="h-4 w-48" />
                <SkeletonBlock className="h-3 w-24" />
              </div>
              <SkeletonBlock className="h-10 w-16" />
              <SkeletonBlock className="h-10 w-24" />
              <SkeletonBlock className="h-4 w-16" />
            </div>
          ))}
        </SkeletonCard>

        <SkeletonCard title={<Heading icon={User}>Información de la Venta</Heading>}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SkeletonField />
            <div className="grid grid-cols-3 gap-2">
              <SkeletonField />
              <SkeletonField className="col-span-2" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldPair />
            <SkeletonField />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldPair />
            <FieldPair />
          </div>
          <FieldPair />
          <FieldPair />
        </SkeletonCard>
      </div>

      <div className="min-w-0 space-y-4 xl:w-[30%] xl:flex-shrink-0">
        <SkeletonCard title={<Heading>Estado del Pedido</Heading>}>
          <SkeletonBlock className="h-5 w-20 rounded-full" />
          <SkeletonBlock className="h-10 w-full" />
        </SkeletonCard>

        <SkeletonCard title={<Heading icon={Receipt}>Resumen</Heading>}>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex justify-between">
              <SkeletonBlock className="h-4 w-28" />
              <SkeletonBlock className="h-4 w-16" />
            </div>
          ))}
          <SkeletonBlock className="h-10 w-full" />
        </SkeletonCard>

        <SkeletonCard title={<Heading icon={MessageSquare}>Notas del Pedido</Heading>}>
          <SkeletonBlock className="h-[200px] w-full" />
          <SkeletonBlock className="h-10 w-full" />
        </SkeletonCard>
      </div>
    </div>
  );
}
