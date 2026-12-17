import { useCallback, useEffect, useState } from "react";
import { toast } from "@/shared/hooks/use-toast";
import { PaginationState } from "@/shared/components/pagination/Pagination";
import { useRowSelection } from "@/shared/components/selection-guard";
import { deletePunchApi, deletePunchesApi, getPunchesApi, savePunchApi } from "../services/attendance.service";
import { Punch, PunchFilters, PunchPayload } from "../types/attendance.types";
import { generatePunchesExcel } from "../utils/generatePunchesExcel";

/** Marcas por pedido al juntar el Excel. */
const EXPORT_PAGE_SIZE = 500;

const errorText = (error: unknown) => (error instanceof Error ? error.message : undefined);

/**
 * Registro de marcas: filtros, paginación y correcciones del supervisor. Sin
 * filtro de fechas se ven las más recientes, 20 por página (como las demás tablas).
 */
export const useAttendancePunches = () => {
  const [filters, setFilters] = useState<PunchFilters>({
    dateFrom: null,
    dateTo: null,
    search: "",
    pointId: null,
  });
  const [pagination, setPagination] = useState<PaginationState>({ p_page: 1, p_size: 20, total: 0 });
  const [items, setItems] = useState<Punch[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPunchesApi(filters, pagination.p_page, pagination.p_size);
      setItems(res.items);
      setPagination((p) => ({ ...p, total: res.total }));
    } catch (error) {
      toast({ title: "Error al cargar las marcas", description: errorText(error), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.p_page, pagination.p_size]);

  useEffect(() => {
    void load();
  }, [load]);

  const changeFilters = (next: Partial<PunchFilters>) => {
    setFilters((f) => ({ ...f, ...next }));
    setPagination((p) => ({ ...p, p_page: 1 }));
  };

  /** Todas las marcas de los filtros aplicados, no solo las de esta página. */
  const fetchAllFiltered = async (): Promise<Punch[]> => {
    const all: Punch[] = [];
    let total = 0;
    let page = 1;
    do {
      const res = await getPunchesApi(filters, page, EXPORT_PAGE_SIZE);
      total = res.total;
      all.push(...res.items);
      if (res.items.length === 0) break;
      page += 1;
    } while (all.length < total);
    return all;
  };

  // La misma selección sirve para exportar y para eliminar en bloque.
  const selection = useRowSelection<Punch>({
    pageKeys: items.map((m) => m.id),
    total: pagination.total,
    getKey: (m) => m.id,
    fetchAll: fetchAllFiltered,
  });

  const save = async (payload: PunchPayload): Promise<boolean> => {
    setSaving(true);
    try {
      await savePunchApi(payload);
      toast({ title: payload.id ? "Marca corregida" : "Marca registrada" });
      await load();
      return true;
    } catch (error) {
      toast({ title: "No se pudo guardar la marca", description: errorText(error), variant: "destructive" });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const remove = async (punch: Punch): Promise<boolean> => {
    setSaving(true);
    try {
      await deletePunchApi(punch.id);
      toast({ title: "Marca eliminada" });
      selection.toggle([punch.id], false);
      await load();
      return true;
    } catch (error) {
      toast({ title: "No se pudo eliminar la marca", description: errorText(error), variant: "destructive" });
      return false;
    } finally {
      setSaving(false);
    }
  };

  /** Elimina varias marcas a la vez (selección de la tabla). */
  const removeMany = async (ids: number[]): Promise<boolean> => {
    setSaving(true);
    try {
      const count = await deletePunchesApi(ids);
      toast({ title: count === 1 ? "1 marca eliminada" : `${count} marcas eliminadas` });
      selection.clear();
      await load();
      return true;
    } catch (error) {
      toast({ title: "No se pudieron eliminar las marcas", description: errorText(error), variant: "destructive" });
      return false;
    } finally {
      setSaving(false);
    }
  };

  /** Excel con las marcas seleccionadas o, sin ninguna, con todas las de los filtros aplicados. */
  const exportar = async () => {
    setExporting(true);
    try {
      const rows = selection.pick(await fetchAllFiltered());

      if (rows.length === 0) {
        toast({ variant: "info", title: "No hay marcas para descargar", description: "Ajusta los filtros e inténtalo de nuevo." });
        return;
      }
      generatePunchesExcel(rows, filters);
    } catch (error) {
      toast({ title: "No se pudo descargar las marcas", description: errorText(error), variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  return {
    filters,
    changeFilters,
    pagination,
    onPageChange: (page: number) => setPagination((p) => ({ ...p, p_page: page })),
    onPageSizeChange: (size: number) => setPagination((p) => ({ ...p, p_size: size, p_page: 1 })),
    items,
    loading,
    saving,
    exporting,
    exportar,
    selection,
    save,
    remove,
    removeMany,
    reload: load,
  };
};
