import { Component, lazy, Suspense, useSyncExternalStore, type ReactNode } from "react";
import { ToastAction } from "@/components/ui/toast";
import { toast } from "@/shared/hooks/use-toast";
import { captureError } from "@/lib/rum";
import { isStaleChunkError } from "@/lib/staleChunkReload";
import { printQueue, type PrintRequest } from "./printDocument";

// El editor (craft, los componentes, los diseños) se carga al imprimir.
// No usa lazyWithReload a propósito: se imprime con un formulario a medio
// llenar (la etiqueta de envío de Crear venta) o justo después de guardar (el
// ticket del POS). Recargar ahí borra lo escrito o deja al cajero sin ticket y
// sin saber si la venta se guardó. Si el chunk es de un build anterior se
// cancela la impresión y se avisa, con un botón para recargar cuando quiera.
const PrintJobRunner = lazy(() => import("./PrintJobRunner"));

/**
 * Lo que imprime printDocument: uno a la vez. Va una vez en App, dentro de
 * la sesión (los Textos de la Configuración leen sus parámetros).
 */
export function PrintHost() {
  const request = useSyncExternalStore(
    printQueue.subscribe,
    printQueue.current,
  );
  if (!request) return null;
  return (
    <PrintErrorBoundary key={request.id} request={request}>
      <Suspense fallback={null}>
        <PrintJobRunner key={request.id} request={request} />
      </Suspense>
    </PrintErrorBoundary>
  );
}

/**
 * PrintHost está fuera de cualquier otro boundary: sin este, un error al
 * cargar o armar la impresión desmontaba la app entera (pantalla en blanco).
 * Responde el pedido como fallido y deja la pantalla como estaba.
 */
class PrintErrorBoundary extends Component<
  { request: PrintRequest; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    const { request } = this.props;
    captureError(error, { source: "print-host", template: request.code });
    if (isStaleChunkError(error)) {
      toast({
        title: "Hay una nueva versión del sistema",
        description:
          "No se pudo imprimir. Tu pantalla sigue igual y lo ya guardado está a salvo: termina o guarda lo que estés haciendo, recarga y vuelve a imprimir.",
        variant: "destructive",
        duration: 60_000,
        action: (
          <ToastAction altText="Recargar la página" onClick={() => window.location.reload()}>
            Recargar
          </ToastAction>
        ),
      });
    } else {
      toast({
        title: "No se pudo imprimir",
        description: error.message,
        variant: "destructive",
      });
    }
    request.done(null);
    printQueue.finish(request.id);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
