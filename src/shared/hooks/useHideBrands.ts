import { useSyncExternalStore } from "react";

import { createLocalFlag } from "@/shared/utils/localFlag";

const flag = createLocalFlag("neura:hide-brands");

/**
 * `[ocultar, setOcultar]` el módulo Marcas de productos. Por defecto se ve.
 * Solo quita de la vista: las marcas ya asignadas se conservan al guardar. Donde
 * una marca ya está en uso (una regla de descuento, un bloque de la tienda) se
 * sigue mostrando, para no esconder algo que tiene efecto.
 */
export function useHideBrands() {
  return [useSyncExternalStore(flag.subscribe, flag.get), flag.set] as const;
}
