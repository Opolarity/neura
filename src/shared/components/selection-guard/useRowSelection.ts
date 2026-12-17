import { useRef, useState } from "react";
import { toastError } from "@/shared/utils/toastError";
import { useDeselectGuard } from "./useDeselectGuard";

export type RowKey = string | number;

interface RowSelectionOptions<T> {
  /** Las filas de la página visible (las que marca la casilla de la cabecera). */
  pageKeys: RowKey[];
  /** Filas que cumplen los filtros vigentes, en todas las páginas. */
  total: number;
  getKey: (row: T) => RowKey;
  /** Todo lo filtrado, sin paginar y en el orden del listado: lo que se exporta sin nada marcado. */
  fetchAll: () => Promise<T[]>;
  /**
   * Solo en listas que llegan completas al navegador: las filas que existen
   * ahora. Lo marcado que ya no está deja de contar (p. ej. tras pagarlo).
   */
  availableKeys?: RowKey[];
}

/**
 * Selección masiva de un listado para exportar (neura-styles, parte 7).
 *
 * Se guardan solo las claves: la selección se conserva al paginar y, al
 * exportar, `pick` recorta lo filtrado, así el Excel sale con las mismas
 * columnas y en el mismo orden que sin selección. Buscar, ordenar o filtrar
 * pasa por `guard`, que pide confirmación y deselecciona.
 */
export const useRowSelection = <T,>({
  pageKeys,
  total,
  getKey,
  fetchAll,
  availableKeys,
}: RowSelectionOptions<T>) => {
  const [marked, setMarked] = useState<Set<RowKey>>(new Set());
  const [selectingAll, setSelectingAll] = useState(false);
  // Cambia al quitar la selección: descarta un «Seleccionar los N» que llegue tarde.
  const run = useRef(0);
  const { guard: deselectGuard, dialogProps } = useDeselectGuard();

  const keys = availableKeys ? new Set(availableKeys.filter((key) => marked.has(key))) : marked;

  const toggle = (toggled: RowKey[], checked: boolean) =>
    setMarked((prev) => {
      const next = new Set(prev);
      toggled.forEach((key) => (checked ? next.add(key) : next.delete(key)));
      return next;
    });

  const clear = () => {
    run.current += 1;
    setMarked(new Set());
  };

  /** Estado de la casilla de un grupo de filas: todas, algunas o ninguna. */
  const stateOf = (group: RowKey[]): boolean | "indeterminate" => {
    const count = group.filter((key) => keys.has(key)).length;
    if (count === 0) return false;
    return count === group.length ? true : "indeterminate";
  };

  /** Marca todo lo filtrado, también las filas de las otras páginas. */
  const selectAll = async () => {
    const current = ++run.current;
    setSelectingAll(true);
    try {
      const rows = await fetchAll();
      if (current === run.current) setMarked(new Set(rows.map(getKey)));
    } catch (error) {
      toastError(error, "No se pudo seleccionar todo");
    } finally {
      setSelectingAll(false);
    }
  };

  return {
    keys,
    count: keys.size,
    total,
    pageKeys,
    stateOf,
    toggle,
    clear,
    selectAll,
    selectingAll,
    /** De las filas dadas, las marcadas; todas si no hay ninguna marcada. */
    pick: (rows: T[]): T[] => (keys.size > 0 ? rows.filter((row) => keys.has(getKey(row))) : rows),
    /** Ejecuta un cambio de listado; con filas marcadas, pide confirmación antes. */
    guard: (action: () => void) => deselectGuard(keys.size, clear, action),
    dialogProps,
  };
};

/** Lo que la barra y la tabla necesitan de la selección, sea cual sea la fila. */
export type RowSelection = Pick<
  ReturnType<typeof useRowSelection>,
  "count" | "total" | "pageKeys" | "stateOf" | "toggle" | "clear" | "selectAll" | "selectingAll"
>;
