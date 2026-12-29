/** Pantalla Aprender. Cada tutorial cuelga de ella con su id: /support/aprender/<id>. */
export const TUTORIALS_PATH = "/support/aprender";

export const tutorialPath = (id: string) => `${TUTORIALS_PATH}/${encodeURIComponent(id)}`;

/** Link para compartir. Usa el dominio en el que está abierto el ERP. */
export const tutorialUrl = (id: string) => `${window.location.origin}${tutorialPath(id)}`;

/** true solo para el link de un tutorial, no para el listado. */
export const isTutorialPath = (pathname: string) =>
  pathname.startsWith(`${TUTORIALS_PATH}/`) && pathname.length > TUTORIALS_PATH.length + 1;
