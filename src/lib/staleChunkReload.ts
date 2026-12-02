/**
 * Recarga la página cuando falla la carga de un chunk de un build anterior.
 *
 * Tras un deploy, una pestaña abierta con el build viejo sigue pidiendo
 * chunks (`/assets/<nombre>-<hash>.js`) que ya no existen en el servidor. El
 * import dinámico falla y, sin esto, React desmonta la pantalla y queda en
 * blanco. Recargar trae el index.html nuevo, que apunta a los chunks vigentes.
 *
 * Se recarga una sola vez por ventana de RELOAD_WINDOW_MS (marca en
 * sessionStorage): si tras recargar vuelve a fallar (sin red, chunk de verdad
 * roto) se deja pasar el error normal en vez de entrar en un bucle.
 *
 * Cada import dinámico decide: `lazyWithReload` (componentes) o
 * `withStaleChunkReload` (otros módulos) recargan solos. La impresión no
 * (PrintHost): avisa sin recargar, para no borrar un formulario a medio llenar.
 * Por eso no se escucha `vite:preloadError` de forma global: ese error llega
 * igual al import que falló, y es ahí donde se decide.
 */
import { lazy } from "react";
import { captureError, flush } from "@/lib/rum";

const STORAGE_KEY = "neura:stale-chunk-reload-at";
const RELOAD_WINDOW_MS = 10_000;

// Chrome, Firefox y Safari dan mensajes distintos para el mismo fallo; el
// último es el del preload de CSS de Vite.
const STALE_CHUNK_ERROR =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS/i;

/** Ya se pidió la recarga: lo que falle mientras tanto no debe mostrar error. */
let reloadPending = false;

export function isStaleChunkError(error: unknown): boolean {
  if (!error) return false;
  const message = error instanceof Error ? error.message : String(error);
  return STALE_CHUNK_ERROR.test(message);
}

/**
 * Reporta el error al RUM y recarga la página. Devuelve `false` (sin recargar)
 * si ya se recargó hace menos de RELOAD_WINDOW_MS o si no hay sessionStorage
 * para evitar el bucle; el que llama muestra entonces el error normal.
 * `reported` evita el doble reporte cuando el error ya pasó por el
 * RumErrorBoundary.
 */
export function reloadForStaleChunk(
  error: unknown,
  { reported = false }: { reported?: boolean } = {},
): boolean {
  if (reloadPending) return true;

  try {
    const now = Date.now();
    const elapsed = now - (Number(window.sessionStorage.getItem(STORAGE_KEY)) || 0);
    if (elapsed >= 0 && elapsed < RELOAD_WINDOW_MS) return false;
    window.sessionStorage.setItem(STORAGE_KEY, String(now));
  } catch {
    return false;
  }

  reloadPending = true;
  if (!reported) captureError(error, { source: "stale-chunk-reload" });
  flush();
  window.location.reload();
  return true;
}

/**
 * Envuelve un import dinámico: si falla por un chunk viejo, recarga y deja la
 * promesa pendiente (Suspense sigue en su fallback hasta que la página se va).
 */
export function withStaleChunkReload<T>(load: () => Promise<T>): Promise<T> {
  return load().catch((error: unknown) => {
    if (reloadPending || (isStaleChunkError(error) && reloadForStaleChunk(error))) {
      return new Promise<T>(() => {});
    }
    throw error;
  });
}

/** `React.lazy` que recarga la página si el chunk es de un build anterior. */
export const lazyWithReload: typeof lazy = (factory) =>
  lazy(() => withStaleChunkReload(factory));
