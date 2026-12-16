import { useSyncExternalStore } from "react";

import { createLocalFlag } from "@/shared/utils/localFlag";

const flag = createLocalFlag("neura:hide-locked-features");

/** `[ocultar, setOcultar]` lo que el plan no incluye. Por defecto se ve con candado. */
export function useHideLockedFeatures() {
  return [useSyncExternalStore(flag.subscribe, flag.get), flag.set] as const;
}
