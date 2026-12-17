import { useState, useEffect, useRef, useCallback } from "react";
import {
  QuotationListItem,
  QuotationsFilters,
  QuotationsPaginationState,
} from "../types/Quotations.types";
import { fetchQuotationsList } from "../services/Quotations.service";
import { quotationListAdapter } from "../adapters/Quotations.adapter";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { useToast } from "@/hooks/use-toast";
import { toastError } from "@/shared/utils/toastError";

const DEFAULT_ORDER = "created_at_desc";

const DEFAULT_FILTERS: QuotationsFilters = {
  search: null,
  order: DEFAULT_ORDER,
  page: 1,
  size: 20,
};

export const useQuotations = () => {
  const [quotations, setQuotations] = useState<QuotationListItem[]>([]);
  // Arranca en true: la primera carga sale al montar; en false se vería un
  // instante el mensaje de tabla vacía antes del skeleton.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<QuotationsFilters>(DEFAULT_FILTERS);
  const [pagination, setPagination] = useState<QuotationsPaginationState>({
    p_page: 1,
    p_size: 20,
    total: 0,
  });

  const filtersRef = useRef<QuotationsFilters>(DEFAULT_FILTERS);
  const { toast } = useToast();

  const updateFilters = useCallback((newFilters: QuotationsFilters) => {
    filtersRef.current = newFilters;
    setFilters(newFilters);
  }, []);

  const loadData = useCallback(async (currentFilters: QuotationsFilters) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchQuotationsList(currentFilters);
      const adapted = quotationListAdapter(response.data.data);
      setQuotations(adapted);
      setPagination({
        p_page: response.data.page.page,
        p_size: response.data.page.size,
        total: response.data.page.total,
      });
    } catch (err) {
      console.error("Error loading quotations:", err);
      setError("Ocurrió un error al cargar las cotizaciones");
      toastError(err, "No se pudieron cargar las cotizaciones");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData(DEFAULT_FILTERS);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const debouncedSearch = useDebounce(search, 500);

  useEffect(() => {
    const currentFilters = filtersRef.current;
    if (debouncedSearch !== (currentFilters.search ?? "")) {
      const newFilters: QuotationsFilters = {
        ...currentFilters,
        search: debouncedSearch || null,
        page: 1,
      };
      updateFilters(newFilters);
      loadData(newFilters);
    }
  }, [debouncedSearch, loadData, updateFilters]);

  const onSearchChange = (value: string) => {
    setSearch(value);
  };

  const onPageChange = (page: number) => {
    const newFilters = { ...filtersRef.current, page };
    updateFilters(newFilters);
    loadData(newFilters);
  };

  const handlePageSizeChange = (size: number) => {
    const newFilters = { ...filtersRef.current, size, page: 1 };
    updateFilters(newFilters);
    loadData(newFilters);
  };

  /** Lo que se aplica desde el pop-up «Filtrar»: por ahora, el orden. */
  const handleApplyFilters = (applied: Pick<QuotationsFilters, "order">) => {
    const newFilters: QuotationsFilters = {
      ...filtersRef.current,
      order: applied.order || DEFAULT_ORDER,
      page: 1,
    };
    updateFilters(newFilters);
    loadData(newFilters);
  };

  const hasActiveFilters = filters.order !== DEFAULT_ORDER;

  return {
    quotations,
    loading,
    error,
    search,
    pagination,
    filters,
    onSearchChange,
    onPageChange,
    handlePageSizeChange,
    handleApplyFilters,
    hasActiveFilters,
  };
};
