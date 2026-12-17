import { SkeletonBlock } from "@/shared/components/page-skeleton";

/** Cuántas tarjetas en gris lleva cada columna: distintas, como un embudo real. */
const CARDS_PER_COLUMN = [4, 3, 2, 3, 1];

/**
 * El tablero mientras llega por primera vez: «Sin etapa» plegada y las
 * columnas con su encabezado y tarjetas en gris, con las mismas medidas que
 * las reales. La cabecera (título, buscador y filtros) la pinta la página.
 */
export default function BoardSkeleton() {
  return (
    <div className="flex h-full gap-3 overflow-x-hidden pb-2" aria-busy="true">
      <div aria-hidden="true" className="flex w-10 shrink-0 flex-col items-center gap-2 rounded-lg border bg-card py-2">
        <SkeletonBlock className="h-4 w-6 rounded-full" />
        <SkeletonBlock className="h-20 w-3" />
      </div>

      {CARDS_PER_COLUMN.map((cards, i) => (
        <section key={i} aria-hidden="true" className="flex w-[270px] shrink-0 flex-col rounded-lg border bg-card">
          <header className="flex items-center justify-between gap-2 rounded-t-lg bg-muted px-3 py-2">
            <SkeletonBlock className="h-3.5 w-28" />
            <SkeletonBlock className="h-4 w-6 rounded-full" />
          </header>
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden p-2">
            {Array.from({ length: cards }, (_, j) => (
              <article key={j} className="space-y-1.5 rounded-md border bg-background p-2">
                <SkeletonBlock className="h-3.5 w-32" />
                <SkeletonBlock className="h-3 w-20" />
                <SkeletonBlock className="h-3 w-full" />
                <div className="flex items-center gap-1.5 pt-0.5">
                  <SkeletonBlock className="h-3 w-12" />
                  <SkeletonBlock className="h-4 w-14 rounded-full" />
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
