/**
 * Preferencia sí/no guardada en localStorage (por navegador), lista para
 * `useSyncExternalStore`. Es solo de vista: qué puede hacer el usuario lo
 * decide el backend. Por defecto false.
 */
export function createLocalFlag(storageKey: string) {
  const listeners = new Set<() => void>();
  // Respaldo si el navegador no deja usar localStorage: vale hasta recargar.
  let memory = false;

  return {
    get(): boolean {
      try {
        return window.localStorage.getItem(storageKey) === "true";
      } catch {
        return memory;
      }
    },
    // El evento `storage` solo llega a las OTRAS pestañas; a esta le avisa el set.
    subscribe(listener: () => void) {
      listeners.add(listener);
      window.addEventListener("storage", listener);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
      };
    },
    set(value: boolean) {
      memory = value;
      try {
        window.localStorage.setItem(storageKey, String(value));
      } catch {
        // Sin localStorage queda en memoria.
      }
      listeners.forEach((listener) => listener());
    },
  };
}
