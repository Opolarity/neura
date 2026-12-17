import { useCallback, useEffect, useState } from "react";
import { useRowSelection } from "@/shared/components/selection-guard";
import { toast } from "@/shared/hooks/use-toast";
import { PaginationState } from "@/shared/components/pagination/Pagination";
import { masterPlanLinesApi } from "../services/planning.service";
import { MasterPlanLine, MasterPlanLinesFilters, MasterPlanLinesResponse } from "../types/planning.types";
import { generateMasterPlanExcel } from "../utils/generateMasterPlanExcel";
import { masterPlanLineKey, withMasterPlanLines } from "../utils/masterPlanSelection";

const EMPTY: MasterPlanLinesResponse = {
  data: [],
  pagination: { p_page: 1, p_size: 20, total: 0 },
  processes: [],
  sizes: [],
  totals: { quantity: 0, sizes: [] },
};

/** Por defecto, lo que no terminó: lo que se mira cada día. */
export const DEFAULT_MASTER_PLAN_FILTERS: MasterPlanLinesFilters = {
  search: "",
  state: "OPEN",
  cutState: null,
  week: null,
  dateFrom: null,
  dateTo: null,
};

/** Las líneas del Plan de producción, paginadas, con sus filtros. */
export const useMasterPlanLines = () => {
  const [response, setResponse] = useState<MasterPlanLinesResponse>(EMPTY);
  const [pagination, setPagination] = useState<PaginationState>({ p_page: 1, p_size: 20, total: 0 });
  const [filters, setFiltersState] = useState<MasterPlanLinesFilters>(DEFAULT_MASTER_PLAN_FILTERS);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await masterPlanLinesApi({ ...filters, page: pagination.p_page, size: pagination.p_size });
      setResponse(data);
      setPagination(data.pagination);
    } catch (error) {
      toast({ title: "Error al cargar el plan de producción: " + (error as Error).message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.p_page, pagination.p_size]);

  useEffect(() => {
    load();
  }, [load]);

  /** Todo lo filtrado, sin paginar. */
  const fetchAll = () => masterPlanLinesApi({ ...filters, page: 1, size: 5000 });

  const selection = useRowSelection<MasterPlanLine>({
    pageKeys: response.data.map(masterPlanLineKey),
    total: pagination.total,
    getKey: masterPlanLineKey,
    fetchAll: async () => (await fetchAll()).data,
  });

  /** El Excel de las líneas marcadas o, sin ninguna, de todo lo filtrado. */
  const exportToExcel = async () => {
    try {
      setExporting(true);
      const plan = await fetchAll();
      generateMasterPlanExcel(selection.count > 0 ? withMasterPlanLines(plan, selection.pick(plan.data)) : plan);
    } catch (error) {
      toast({ title: "No se pudo exportar: " + (error as Error).message, variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  return {
    ...response,
    pagination,
    filters,
    loading,
    exporting,
    exportToExcel,
    selection,
    setFilters: (next: MasterPlanLinesFilters) => {
      setFiltersState(next);
      setPagination((prev) => ({ ...prev, p_page: 1 }));
    },
    setPage: (page: number) => setPagination((prev) => ({ ...prev, p_page: page })),
    setPageSize: (size: number) => setPagination((prev) => ({ ...prev, p_size: size, p_page: 1 })),
  };
};
