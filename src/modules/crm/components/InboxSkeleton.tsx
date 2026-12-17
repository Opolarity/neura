import { SkeletonBlock } from "@/shared/components/page-skeleton";
import { cn } from "@/shared/utils/utils";

/**
 * Las filas de la lista de chats mientras llega la primera página: avatar,
 * nombre con la hora, el número y el último mensaje, como una fila real.
 */
export const ConversationRowsSkeleton = ({ rows = 8 }: { rows?: number }) => (
  <ul aria-busy="true">
    {Array.from({ length: rows }, (_, i) => (
      <li key={i} aria-hidden="true" className="flex gap-2.5 border-b px-3 py-2.5 last:border-b-0">
        <SkeletonBlock className="h-8 w-8 shrink-0 rounded-full" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <SkeletonBlock className="h-3.5 w-28" />
            <SkeletonBlock className="h-3 w-8" />
          </div>
          <SkeletonBlock className="h-3 w-20" />
          <SkeletonBlock className="h-3 w-full" />
        </div>
      </li>
    ))}
  </ul>
);

/** Burbujas del chat: a la izquierda las del cliente, a la derecha las del negocio. */
const BUBBLES: { mine: boolean; width: string }[] = [
  { mine: false, width: "w-56" },
  { mine: false, width: "w-40" },
  { mine: true, width: "w-64" },
  { mine: false, width: "w-48" },
  { mine: true, width: "w-36" },
  { mine: true, width: "w-52" },
];

/**
 * El chat abierto mientras llega la lista (al entrar se abre la primera
 * conversación): encabezado, mensajes y caja de escribir en gris, sobre el
 * mismo fondo oscuro del chat real.
 */
export const ConversationPaneSkeleton = () => (
  <div className="flex min-h-0 flex-1 flex-col" aria-busy="true">
    <header className="flex items-center gap-3 border-b bg-background px-4 py-2.5" aria-hidden="true">
      <SkeletonBlock className="h-8 w-8 shrink-0 rounded-full" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <SkeletonBlock className="h-3.5 w-40" />
        <SkeletonBlock className="h-3 w-64" />
      </div>
      <SkeletonBlock className="h-8 w-20" />
      <SkeletonBlock className="h-8 w-8" />
    </header>

    <div className="min-h-0 flex-1 space-y-3 overflow-hidden bg-chat px-4 py-4" aria-hidden="true">
      {BUBBLES.map((b, i) => (
        <div key={i} className={cn("flex", b.mine ? "justify-end" : "justify-start")}>
          {/* Sobre el fondo oscuro el gris de siempre no se ve: va más claro. */}
          <div className={cn("h-9 rounded-2xl bg-background/15 animate-pulse", b.width)} />
        </div>
      ))}
    </div>

    <footer className="border-t border-chat-border bg-chat px-3 py-2" aria-hidden="true">
      <div className="flex items-center gap-2">
        <div className="h-10 w-10 shrink-0 rounded-full bg-background/15 animate-pulse" />
        <div className="h-10 flex-1 rounded-3xl bg-background/90" />
        <div className="h-10 w-10 shrink-0 rounded-full bg-background/15 animate-pulse" />
      </div>
    </footer>
  </div>
);
