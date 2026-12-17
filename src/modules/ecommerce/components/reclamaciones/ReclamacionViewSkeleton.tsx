import { MessageSquare } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { SkeletonBlock } from "@/shared/components/page-skeleton";

/** Un dato de solo lectura: la etiqueta encima y el valor debajo. */
const FieldSkeleton = ({ className }: { className?: string }) => (
  <div className={className ? `space-y-2 ${className}` : "space-y-2"}>
    <SkeletonBlock className="h-3.5 w-24" />
    <SkeletonBlock className="h-5 w-36" />
  </div>
);

/** Un texto largo: la etiqueta y dos renglones. */
const LongFieldSkeleton = () => (
  <div className="space-y-2">
    <SkeletonBlock className="h-3.5 w-40" />
    <SkeletonBlock className="h-4 w-full" />
    <SkeletonBlock className="h-4 w-2/3" />
  </div>
);

/** Una Card con su título real, como las de la página (título `text-lg`). */
const SectionCard = ({
  title,
  className,
  children,
}: {
  title: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) => (
  <Card className={className} aria-busy="true">
    <CardHeader className="pb-3">
      <CardTitle className="text-lg flex items-center gap-2">{title}</CardTitle>
    </CardHeader>
    <CardContent aria-hidden="true">{children}</CardContent>
  </Card>
);

const GRID = "grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3";

/**
 * Lo que se ve mientras llega la reclamación: las mismas Cards con sus títulos
 * y los datos en gris. La de apoderado no sale: solo aplica a menores y aún no
 * se sabe. La cabecera (volver, título y responder) la pinta la página.
 */
export default function ReclamacionViewSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <SectionCard title="Datos del reclamante">
          <div className={GRID}>
            {Array.from({ length: 10 }, (_, i) => (
              <FieldSkeleton key={i} />
            ))}
            <FieldSkeleton className="sm:col-span-2 md:col-span-3" />
          </div>
        </SectionCard>

        <SectionCard title="Detalle del reclamo">
          <div className="space-y-6">
            <div className={GRID}>
              {Array.from({ length: 6 }, (_, i) => (
                <FieldSkeleton key={i} />
              ))}
            </div>
            <Separator />
            <div className="space-y-6">
              <LongFieldSkeleton />
              <LongFieldSkeleton />
              <LongFieldSkeleton />
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="space-y-4">
        <SectionCard title="Estado">
          <div className="space-y-4">
            <SkeletonBlock className="h-10 w-full" />
            <FieldSkeleton />
            <FieldSkeleton />
          </div>
        </SectionCard>

        <SectionCard
          className="h-[480px]"
          title={
            <>
              <MessageSquare className="w-5 h-5" />
              Notas internas
            </>
          }
        >
          <div className="space-y-3">
            {["h-16", "h-24", "h-16"].map((height, i) => (
              <SkeletonBlock key={i} className={`${height} w-full rounded-lg`} />
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
