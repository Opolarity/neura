/**
 * Catálogo de permisos — fuente de verdad: tabla `permissions` del backend.
 *
 * Los permisos son sueltos: se conceden y se revisan uno por uno, por su
 * `code`. El módulo y la pantalla en que se muestran salen de
 * data/permissionScreens y son solo presentación.
 */
export type PermissionType = "route" | "component";

/** Fila cruda que devuelve la edge function `get-permissions`. */
export interface PermissionCatalogApiItem {
  id: number;
  code: string;
  name: string;
  type: PermissionType;
  parent_id: number | null;
}

export interface PermissionsCatalogApiResponse {
  permissions: PermissionCatalogApiItem[];
}

/** Un permiso, tal como se marca en la pantalla. */
export interface PermissionAction {
  id: number;
  code: string;
  label: string;
}

export interface PermissionScreen {
  name: string;
  description: string;
  actions: PermissionAction[];
  /**
   * Permiso que deja entrar a la pantalla: marcar otra acción lo marca y
   * quitarlo quita las demás. null si el plan no lo incluye.
   */
  entryId: number | null;
}

export interface PermissionModule {
  name: string;
  screens: PermissionScreen[];
}

export interface PermissionCatalog {
  modules: PermissionModule[];
  allPermissionIds: number[];
}
