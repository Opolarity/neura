import { useSyncExternalStore } from "react";

// Preferencia de vista, no un permiso: ocultar lo que el plan no incluye.
// Vive en localStorage (por navegador); qué puede hacer el usuario lo sigue
// decidiendo el backend.
const STORAGE_KEY = "neura:hide-locked-features";

const listeners = new Set<() => void>();
// Respaldo si el navegador no deja usar localStorage: vale hasta recargar.
let memory = false;

function getSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return memory;
  }
}

// El evento `storage` solo llega a las OTRAS pestañas; a esta le avisa el set.
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function setHideLockedFeatures(hide: boolean) {
  memory = hide;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(hide));
  } catch {
    // Sin localStorage queda en memoria.
  }
  listeners.forEach((listener) => listener());
}

/** `[ocultar, setOcultar]`. Por defecto false: se ven con candado. */
export function useHideLockedFeatures() {
  return [useSyncExternalStore(subscribe, getSnapshot), setHideLockedFeatures] as const;
}
