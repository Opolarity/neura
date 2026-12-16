import {
  PermissionCatalog,
  PermissionModule,
  PermissionScreen,
  PermissionsCatalogApiResponse,
} from "../types/Permissions.types";
import { OTHER_MODULE, PERMISSION_MODULES } from "../data/permissionScreens";

/**
 * Ubica cada permiso del catálogo en su módulo y pantalla.
 *
 * NINGÚN permiso puede quedar fuera: si no se mostrara, el usuario no podría
 * verlo ni quitarlo. Los que no están en permissionScreens salen en «Otros»
 * con el nombre que tienen en la base.
 */
export const permissionsCatalogAdapter = (
  response: PermissionsCatalogApiResponse
): PermissionCatalog => {
  const items = response.permissions ?? [];
  const byCode = new Map(items.map((item) => [item.code, item]));
  const placed = new Set<string>();

  const modules: PermissionModule[] = PERMISSION_MODULES.map((module) => ({
    name: module.name,
    screens: module.screens.flatMap((screen): PermissionScreen[] => {
      // El catálogo trae solo lo que el plan incluye: el resto no se muestra.
      const actions = screen.actions.flatMap(({ code, label }) => {
        const item = byCode.get(code);
        if (!item) return [];
        placed.add(code);
        return [{ id: item.id, code, label }];
      });

      if (actions.length === 0) return [];

      return [
        {
          name: screen.name,
          description: screen.description,
          actions,
          entryId: byCode.get(screen.actions[0].code)?.id ?? null,
        },
      ];
    }),
  }));

  const unplaced: PermissionScreen[] = items
    .filter((item) => !placed.has(item.code))
    .map((item) => ({
      name: item.name,
      description: "",
      actions: [{ id: item.id, code: item.code, label: "Permitir" }],
      entryId: item.id,
    }));

  return {
    modules: modules
      .map((module) =>
        module.name === OTHER_MODULE
          ? { ...module, screens: [...module.screens, ...unplaced] }
          : module
      )
      .filter((module) => module.screens.length > 0),
    allPermissionIds: items.map((item) => item.id),
  };
};
