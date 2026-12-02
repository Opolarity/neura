import { useEffect, useState } from "react";
import { RumErrorBoundary } from "@opolarity/rum/react";
import { Button } from "@/components/ui/button";
import { isStaleChunkError, reloadForStaleChunk } from "@/lib/staleChunkReload";

/**
 * Error boundary global del area autenticada: reporta el error de render al
 * RUM y muestra un fallback dentro del <main>, sin tapar sidebar ni header.
 * Si el error es un chunk de un build anterior (deploy con la pestaña
 * abierta), recarga la página una vez en vez de mostrar el error.
 */
export function RumBoundary({ children }: { children: React.ReactNode }) {
  return (
    <RumErrorBoundary name="dashboard" fallback={(error) => <RumErrorFallback error={error} />}>
      {children}
    </RumErrorBoundary>
  );
}

function RumErrorFallback({ error }: { error: Error }) {
  const [reloading, setReloading] = useState(() => isStaleChunkError(error));

  useEffect(() => {
    // El boundary ya lo reportó al RUM (componentDidCatch): no se reporta dos veces.
    if (reloading && !reloadForStaleChunk(error, { reported: true })) setReloading(false);
  }, [error, reloading]);

  if (reloading) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
        Hay una nueva versión del sistema. Cargándola…
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <h2 className="text-lg font-semibold">Algo salió mal</h2>
      <p className="text-sm text-muted-foreground">
        Ocurrió un error inesperado. Ya quedó registrado; vuelve a cargar la página para continuar.
      </p>
      <Button variant="outline" onClick={() => window.location.reload()}>
        Recargar
      </Button>
    </div>
  );
}
