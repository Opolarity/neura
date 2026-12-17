import { SkeletonBlock } from "@/shared/components/page-skeleton";

/**
 * Lo que se ve mientras llegan los tutoriales: el buscador, las categorías y
 * las tarjetas de video en gris, con el mismo grid de la página. El título lo
 * pinta la página, de verdad.
 */
export const LearningSkeleton = () => (
  <div className="flex flex-col gap-4" aria-busy="true">
    <div className="flex flex-col gap-3" aria-hidden="true">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SkeletonBlock className="h-10 w-full sm:max-w-sm" />
        <SkeletonBlock className="h-10 w-full sm:w-[220px]" />
      </div>
      <div className="flex flex-wrap gap-2">
        {["w-20", "w-28", "w-24", "w-32"].map((width) => (
          <SkeletonBlock key={width} className={`h-8 rounded-full ${width}`} />
        ))}
      </div>
    </div>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm">
          <SkeletonBlock className="aspect-video h-auto w-full rounded-none" />
          <div className="flex flex-col gap-2 p-4">
            <SkeletonBlock className="h-4 w-4/5" />
            <SkeletonBlock className="h-3 w-24" />
            <div className="flex gap-1 pt-1">
              <SkeletonBlock className="h-5 w-16 rounded-full" />
              <SkeletonBlock className="h-5 w-12 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);
