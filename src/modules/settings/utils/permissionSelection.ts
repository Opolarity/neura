import { PermissionModule } from "../types/Permissions.types";

/**
 * Marca o quita un permiso. Dentro de su pantalla, marcar una acción marca
 * también la que deja entrar, y quitar esa quita las demás. Lo que el rol ya
 * traía guardado no se corrige solo: únicamente cambia lo que se toca.
 */
export const togglePermission = (
  current: number[],
  modules: PermissionModule[],
  id: number
): number[] => {
  const next = new Set(current);
  const screen = modules
    .flatMap((module) => module.screens)
    .find((item) => item.actions.some((action) => action.id === id));

  if (next.has(id)) {
    next.delete(id);
    if (screen?.entryId === id) {
      screen.actions.forEach((action) => next.delete(action.id));
    }
  } else {
    next.add(id);
    if (screen?.entryId != null) next.add(screen.entryId);
  }

  return Array.from(next);
};
