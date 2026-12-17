import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { SALES_SITUATION_PARAM } from "../utils/salesDeepLinks";
import {
  SaleListItem,
  SalesFilters,
  SalesPaginationState,
  SaleType,
  SaleSituation,
} from "../types/Sales.types";
import {
  fetchSalesList,
  fetchSaleTypes,
  fetchSaleSituations,
} from "../services/Sales.service";
import { salesListAdapter } from "../adapters/Sales.adapter";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { useToast } from "@/hooks/use-toast";
import { toastError } from "@/shared/utils/toastError";

export const useSales = () => {
  const [sales, setSales] = useState<SaleListItem[]>([]);
  const [saleTypes, setSaleTypes] = useState<SaleType[]>([]);
  const [saleSituations, setSaleSituations] = useState<SaleSituation[]>([]);
  // Arranca en true: la primera carga sale al montar; en false se vería un
  // instante el mensaje de tabla vacía antes del skeleton.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<SalesPaginationState>({
    p_page: 1,
    p_size: 20,
    total: 0,
  });
  const [isOpenFilterModal, setIsOpenFilterModal] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  // Las alertas del dashboard llegan con ?situation_id=<id>: la primera carga
  // ya sale con ese estado filtrado, igual que si se eligiera en el modal.
  const initialSituationId = Number(searchParams.get(SALES_SITUATION_PARAM)) || null;
  const [filters, setFilters] = useState<SalesFilters>({
    search: null,
    situationId: initialSituationId,
    saleType: null,
    startDate: null,
    endDate: null,
    startTime: null,
    endTime: null,
    consignament: null,
    paymentStatus: null,
    order: "date_desc",
    page: 1,
    size: 20,
  });
  const [selectedSales, setSelectedSales] = useState<number[]>([]);
  const filtersRef = useRef(filters);
  // Descarta respuestas obsoletas: loadData se dispara desde el search
  // debounced, page, order y size, y ahora encadena una segunda consulta.
  const requestIdRef = useRef(0);

  const navigate = useNavigate();
  const { toast } = useToast();

  const updateFilters = useCallback((newFilters: SalesFilters) => {
    filtersRef.current = newFilters;
    setFilters(newFilters);
  }, []);

  const loadData = useCallback(async (currentFilters: SalesFilters) => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);

    try {
      const response = await fetchSalesList(currentFilters);
      const { sales: salesData, pagination: paginationData } =
        salesListAdapter(response);

      if (requestId !== requestIdRef.current) return;
      setSales(salesData);
      setPagination(paginationData);
    } catch (err) {
      console.error("Error loading sales:", err);
      if (requestId !== requestIdRef.current) return;
      setError("Ocurrió un error al cargar las ventas");
      toastError(err, "No se pudieron cargar las ventas");
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [toast]);

  // Load initial data and metadata
  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [types, situations] = await Promise.all([
          fetchSaleTypes(),
          fetchSaleSituations(),
        ]);
        setSaleTypes(types);
        setSaleSituations(situations);
      } catch (err) {
        console.error("Error loading metadata:", err);
      }
    };
    loadMetadata();
  }, []);

  // Debounced search
  const debouncedSearch = useDebounce(search, 500);

  useEffect(() => {
    const currentFilters = filtersRef.current;
    if (debouncedSearch !== currentFilters.search) {
      const newFilters = { ...currentFilters, search: debouncedSearch || null, page: 1 };
      updateFilters(newFilters);
      loadData(newFilters);
    }
  }, [debouncedSearch, loadData, updateFilters]);

  // Initial load
  useEffect(() => {
    loadData(filters);
  }, []);

  // El filtro ya quedó en el estado: se quita de la URL para que "Limpiar
  // filtros" seguido de recargar no lo vuelva a aplicar.
  useEffect(() => {
    if (!searchParams.has(SALES_SITUATION_PARAM)) return;
    const next = new URLSearchParams(searchParams);
    next.delete(SALES_SITUATION_PARAM);
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const onSearchChange = (value: string) => {
    setSearch(value);
  };

  const onPageChange = (page: number) => {
    const newFilters = { ...filtersRef.current, page };
    updateFilters(newFilters);
    loadData(newFilters);
  };

  const onOrderChange = (order: string) => {
    const newFilters = { ...filtersRef.current, order, page: 1 };
    updateFilters(newFilters);
    loadData(newFilters);
  };

  const handlePageSizeChange = (size: number) => {
    const newFilters = { ...filtersRef.current, size, page: 1 };
    updateFilters(newFilters);
    loadData(newFilters);
  };

  // Solo actúa sobre la página visible: lo seleccionado en otras páginas se
  // conserva. Si la página está a medias, la completa.
  const toggleSelectAll = () => {
    const pageIds = sales.map((sale) => sale.id);
    const allPageSelected =
      pageIds.length > 0 && pageIds.every((id) => selectedSales.includes(id));
    setSelectedSales((prev) =>
      allPageSelected
        ? prev.filter((id) => !pageIds.includes(id))
        : [...prev, ...pageIds.filter((id) => !prev.includes(id))],
    );
  };

  const clearSelection = () => setSelectedSales([]);

  const toggleSaleSelection = (saleId: number) => {
    setSelectedSales((prev) =>
      prev.includes(saleId)
        ? prev.filter((id) => id !== saleId)
        : [...prev, saleId]
    );
  };

  const onOpenFilterModal = () => {
    setIsOpenFilterModal(true);
  };

  const onCloseFilterModal = () => {
    setIsOpenFilterModal(false);
  };

  const onApplyFilter = (newFilters: Partial<SalesFilters>) => {
    const updatedFilters = {
      ...filtersRef.current,
      ...newFilters,
      page: 1,
    };
    updateFilters(updatedFilters);
    loadData(updatedFilters);
    setIsOpenFilterModal(false);
  };

  const onClearFilters = () => {
    const clearedFilters: SalesFilters = {
      search: null,
      situationId: null,
      saleType: null,
      startDate: null,
      endDate: null,
      startTime: null,
      endTime: null,
      consignament: null,
      paymentStatus: null,
      order: "date_desc",
      page: 1,
      size: filtersRef.current.size,
    };
    updateFilters(clearedFilters);
    setSearch("");
    loadData(clearedFilters);
    setIsOpenFilterModal(false);
  };

  const goToNewSale = () => {
    navigate("/sales/create");
  };

  const goToSaleDetail = (id: number) => {
    navigate(`/sales/edit/${id}`);
  };

  const hasActiveFilters =
    filters.situationId !== null ||
    filters.saleType !== null ||
    filters.startDate !== null ||
    filters.endDate !== null ||
    filters.startTime !== null ||
    filters.endTime !== null ||
    filters.consignament !== null ||
    filters.paymentStatus !== null;

  return {
    sales,
    saleTypes,
    saleSituations,
    loading,
    error,
    search,
    pagination,
    isOpenFilterModal,
    filters,
    selectedSales,
    hasActiveFilters,
    onSearchChange,
    onPageChange,
    onOrderChange,
    handlePageSizeChange,
    toggleSelectAll,
    toggleSaleSelection,
    clearSelection,
    onOpenFilterModal,
    onCloseFilterModal,
    onApplyFilter,
    onClearFilters,
    goToNewSale,
    goToSaleDetail,
  };
};
