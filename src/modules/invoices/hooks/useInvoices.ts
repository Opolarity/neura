import { useState, useEffect, useCallback, useRef } from "react";
import { getInvoicesApi, getInvoiceTypesApi } from "../services/Invoices.services";
import { invoicesAdapter, invoiceTypesAdapter } from "../adapters/Invoices.adapters";
import { generateInvoicesExcel } from "../utils/generateInvoicesExcel";
import type { InvoiceItem, InvoiceType } from "../types/Invoices.types";
import { toast } from "@/shared/hooks/use-toast";
import { toastError } from "@/shared/utils/toastError";

export interface ActiveInvoiceFilters {
  declared?: boolean | null;
  types?: number[] | null;
  min_mount?: number | null;
  max_mount?: number | null;
  start_date?: string | null;
  end_date?: string | null;
}

export const useInvoices = () => {
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState(false);
  const [pagination, setPagination] = useState({ p_page: 1, p_size: 20, total: 0 });
  const [activeFilters, setActiveFilters] = useState<ActiveInvoiceFilters>({});
  const [invoiceTypes, setInvoiceTypes] = useState<InvoiceType[]>([]);
  const [loadingInvoiceTypes, setLoadingInvoiceTypes] = useState(true);
  const [search, setSearch] = useState("");
  // Comprobantes marcados para exportar. Se guarda la fila entera, no solo el id:
  // la selección se conserva al paginar y el Excel necesita filas de otras páginas.
  const [selected, setSelected] = useState<Map<number, InvoiceItem>>(new Map());
  const [selectingAll, setSelectingAll] = useState(false);
  // Cambia al quitar la selección: descarta un «Seleccionar los N» que llegue tarde.
  const selectionRun = useRef(0);

  useEffect(() => {
    const fetchInvoiceTypes = async () => {
      setLoadingInvoiceTypes(true);
      try {
        const apiResponse = await getInvoiceTypesApi();
        setInvoiceTypes(invoiceTypesAdapter(apiResponse));
      } catch (err) {
        console.error("Error fetching invoice types:", err);
      } finally {
        setLoadingInvoiceTypes(false);
      }
    };

    fetchInvoiceTypes();
  }, []);

  // La búsqueda vive aparte de los filtros del modal ("Limpiar" no la borra),
  // pero viaja en cada petición.
  const fetchInvoices = useCallback(async (
    page: number,
    size: number,
    filters: ActiveInvoiceFilters,
    searchTerm: string,
  ) => {
    setLoading(true);
    try {
      const apiResponse = await getInvoicesApi({ p_page: page, p_size: size, search: searchTerm, ...filters });
      const adapted = invoicesAdapter(apiResponse);

      setInvoices(adapted.data);
      // Las marcadas que se vuelven a traer se actualizan (p. ej. si ya se declararon).
      setSelected((prev) => {
        if (!adapted.data.some((i) => prev.has(i.id))) return prev;
        const next = new Map(prev);
        adapted.data.forEach((i) => next.has(i.id) && next.set(i.id, i));
        return next;
      });
      setPagination({ p_page: page, p_size: size, total: adapted.page.total });
    } catch (err) {
      console.error("Error fetching invoices:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices(1, 20, {}, "");
  }, [fetchInvoices]);

  const onPageChange = (page: number) => fetchInvoices(page, pagination.p_size, activeFilters, search);
  const onPageSizeChange = (size: number) => fetchInvoices(1, size, activeFilters, search);

  const onSearchChange = (value: string) => {
    const term = value.trim();
    setSearch(term);
    fetchInvoices(1, pagination.p_size, activeFilters, term);
  };

  const applyFilters = (filters: ActiveInvoiceFilters) => {
    setActiveFilters(filters);
    fetchInvoices(1, pagination.p_size, filters, search);
  };

  const clearFilters = () => {
    setActiveFilters({});
    fetchInvoices(1, pagination.p_size, {}, search);
  };

  const hasActiveFilters = Object.values(activeFilters).some((v) => v !== null && v !== undefined);

  const toggleSelection = (invoice: InvoiceItem, checked: boolean) =>
    setSelected((prev) => {
      const next = new Map(prev);
      if (checked) next.set(invoice.id, invoice);
      else next.delete(invoice.id);
      return next;
    });

  /** Marca o desmarca los comprobantes de la página visible. */
  const toggleSelectAll = (checked: boolean) =>
    setSelected((prev) => {
      const next = new Map(prev);
      invoices.forEach((i) => (checked ? next.set(i.id, i) : next.delete(i.id)));
      return next;
    });

  const clearSelection = () => {
    selectionRun.current += 1;
    setSelected(new Map());
  };

  // Todos los comprobantes que cumplen los filtros y la búsqueda vigentes, no
  // solo la página visible: el backend no tiene modo "sin paginar", así que se
  // pide una única página del tamaño del total.
  const fetchAllFiltered = async (): Promise<InvoiceItem[]> => {
    const apiResponse = await getInvoicesApi({
      ...activeFilters,
      search,
      p_page: 1,
      p_size: pagination.total || 9999,
    });
    return invoicesAdapter(apiResponse).data;
  };

  /** Marca todos los comprobantes filtrados, también los de las otras páginas. */
  const selectAllFiltered = async () => {
    const run = ++selectionRun.current;
    setSelectingAll(true);
    try {
      const rows = await fetchAllFiltered();
      if (run === selectionRun.current) setSelected(new Map(rows.map((i) => [i.id, i])));
    } catch (error) {
      toastError(error, "No se pudieron seleccionar todos los comprobantes");
    } finally {
      setSelectingAll(false);
    }
  };

  // Exporta los comprobantes marcados (de cualquier página) o, si no hay
  // ninguno, todos los filtrados. En los dos casos, en el orden del listado (ID descendente).
  const exportToExcel = async () => {
    setExportLoading(true);
    try {
      const rows =
        selected.size > 0
          ? [...selected.values()].sort((a, b) => b.id - a.id)
          : await fetchAllFiltered();

      if (rows.length === 0) {
        toast({
          title: "Sin datos",
          description: "No hay comprobantes que cumplan los filtros aplicados",
          variant: "info",
        });
        return;
      }

      generateInvoicesExcel(rows, activeFilters);
      toast({
        title: "Excel generado",
        description: rows.length === 1 ? "1 comprobante exportado" : `${rows.length} comprobantes exportados`,
        variant: "success",
      });
    } catch (error) {
      toastError(error, "No se pudo generar el Excel");
    } finally {
      setExportLoading(false);
    }
  };

  return {
    invoices,
    loading,
    pagination,
    onPageChange,
    onPageSizeChange,
    activeFilters,
    applyFilters,
    clearFilters,
    hasActiveFilters,
    invoiceTypes,
    loadingInvoiceTypes,
    search,
    onSearchChange,
    selected,
    toggleSelection,
    toggleSelectAll,
    selectAllFiltered,
    selectingAll,
    clearSelection,
    exportToExcel,
    exportLoading,
  };
};
