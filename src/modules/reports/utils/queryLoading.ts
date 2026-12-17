/**
 * ¿La consulta está trayendo datos nuevos?
 *
 * Con `placeholderData: keepPreviousData` react-query conserva las filas
 * anteriores al cambiar de página o de filtro y `isLoading` ya no vuelve a ser
 * verdadero: quien avisa es `isPlaceholderData`. No se usa `isFetching` porque
 * también salta con los refrescos en segundo plano, donde no cambió nada.
 */
export const isQueryReloading = (query: { isLoading: boolean; isPlaceholderData: boolean }) =>
  query.isLoading || query.isPlaceholderData;
