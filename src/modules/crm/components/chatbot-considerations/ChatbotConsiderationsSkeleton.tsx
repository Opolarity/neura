import { Card, CardContent } from "@/components/ui/card";
import { SkeletonBlock, SkeletonToggle } from "@/shared/components/page-skeleton";

/** Un párrafo editable: la fila de etiquetas y botones, y dos o tres renglones de texto. */
const ParagraphSkeleton = ({ lines }: { lines: number }) => (
  <div className="rounded-md border px-3 py-2">
    <div className="flex items-start justify-between gap-2">
      <SkeletonBlock className="h-5 w-16 rounded-full" />
      <div className="flex items-center gap-2">
        <SkeletonBlock className="h-7 w-7" />
        <SkeletonBlock className="h-6 w-11 rounded-full" />
      </div>
    </div>
    <div className="mt-2 space-y-2">
      {Array.from({ length: lines }, (_, i) => (
        <SkeletonBlock key={i} className={i === lines - 1 ? "h-4 w-2/3" : "h-4 w-full"} />
      ))}
    </div>
  </div>
);

/**
 * Lo que se ve mientras llegan las consideraciones del chatbot: el buscador, el
 * índice de temas y los párrafos en gris, con el mismo grid de la página. La
 * cabecera (título y «Agregar») la pinta la página, de verdad.
 */
export default function ChatbotConsiderationsSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4" aria-busy="true">
      <Card aria-hidden="true">
        <CardContent className="!p-3 flex flex-wrap items-center gap-3">
          <SkeletonBlock className="h-10 min-w-[220px] flex-1" />
          <SkeletonToggle variant="checkbox" />
          <SkeletonBlock className="h-10 w-44" />
        </CardContent>
      </Card>

      <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-[240px_minmax(0,1fr)]" aria-hidden="true">
        <Card className="hidden min-h-0 overflow-hidden md:block">
          <CardContent className="!p-2 space-y-1">
            <p className="px-2 py-1 text-xs text-muted-foreground">Temas</p>
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="flex items-center gap-1.5 px-2 py-1.5">
                <SkeletonBlock className="h-3.5 w-3.5" />
                <SkeletonBlock className="h-4 flex-1" />
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="min-h-0 space-y-2 overflow-hidden pb-8 pr-1">
          <SkeletonBlock className="h-3 w-32" />
          {[3, 2].map((paragraphs, s) => (
            <div key={s} className="space-y-2">
              <div className="flex items-center justify-between gap-2 border-b pb-1 pt-2">
                <SkeletonBlock className="h-6 w-56" />
                <SkeletonBlock className="h-7 w-28" />
              </div>
              {Array.from({ length: paragraphs }, (_, i) => (
                <ParagraphSkeleton key={i} lines={i % 2 === 0 ? 3 : 2} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
