import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Movement,
  MovementFilters,
  MovementType,
  MovementCategory,
  PaymentMethod,
  BusinessAccount,
  PaginationState,
  MovementSummary,
} from "../types/Movements.types";
import {
  movementsApi,
  movementTypesApi,
  movementCategoriesApi,
  movementSalesChannels,
} from "../services/movements.service";
import {
  movementAdapter,
  calculateMovementSummary,
} from "../adapters/Movement.adapter";
import { useDebounce } from "@/shared/hooks/useDebounce";
import {
  getBusinessAccountIsActiveTrue,
  getPaymentMethodsIsActiveTrue,
} from "@/shared/services/service";

const DEFAULT_FILTERS: MovementFilters = {
  search: null,
  page: 1,
  size: 20,
  type: null,
  class: null,
  bussines_account: null,
  payment_method: null,
  start_date: null,
  end_date: null,
  branches: null,
  order: null,
  sale_type: null,
};

export const useMovements = () => {
  const [movements, setMovements] = useState<Movement[]>([]);
  // Arranca en true: la primera carga sale al montar; en false se vería un
  // instante el mensaje de tabla vacía antes del skeleton.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pagination, setPagination] = useState<PaginationState>({
    p_page: 1,
    p_size: 20,
    total: 0,
  });

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<MovementFilters>(DEFAULT_FILTERS);
  const [isOpenFilterModal, setIsOpenFilterModal] = useState(false);

  const [selectedMovements, setSelectedMovements] = useState<number[]>([]);

  const [salesChannels, setSalesChannels] = useState<
    { label: string; value: string }[]
  >([]);
  const [movementTypes, setMovementTypes] = useState<MovementType[]>([]);
  const [categories, setCategories] = useState<MovementCategory[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [businessAccounts, setBusinessAccounts] = useState<BusinessAccount[]>(
    [],
  );

  const [summary, setSummary] = useState<MovementSummary>({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
  });

  const navigate = useNavigate();
  const debouncedSearch = useDebounce(search, 500);

  const loadMovements = async (currentFilters?: MovementFilters) => {
    setLoading(true);
    setError(null);

    try {
      const response = await movementsApi(currentFilters);
      const { movements: formattedMovements, pagination: paginationData } =
        movementAdapter(response);

      setMovements(formattedMovements);
      setPagination(paginationData);

      const summaryData = calculateMovementSummary(formattedMovements);
      setSummary(summaryData);
    } catch (err) {
      console.error("Error loading movements:", err);
      setError("Ocurrió un error al cargar los movimientos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadReferenceData = async () => {
      try {
        const [types, cats, payments, accounts, sch] = await Promise.all([
          movementTypesApi(),
          movementCategoriesApi(),
          // El filtro del listado sí incluye "Crédito"/"Débito" y la cuenta
          // CRE: los movimientos de crédito de franquicia existen y hay que
          // poder buscarlos. La exclusión aplica al formulario de alta.
          getPaymentMethodsIsActiveTrue(true),
          getBusinessAccountIsActiveTrue(true),
          movementSalesChannels(),
        ]);

        setMovementTypes(types);
        setCategories(cats);
        setPaymentMethods(payments);
        setBusinessAccounts(accounts);
        setSalesChannels(sch.map((s) => ({ label: s.name, value: s.id.toString() })));
      } catch (err) {
        console.error("Error loading reference data:", err);
      }
    };

    loadReferenceData();
    loadMovements(filters);
  }, []);

  useEffect(() => {
    if (debouncedSearch !== filters.search) {
      const newFilters = { ...filters, search: debouncedSearch, page: 1 };
      setFilters(newFilters);
      loadMovements(newFilters);
    }
  }, [debouncedSearch]);

  const onSearchChange = (value: string) => {
    setSearch(value);
  };

  const onPageChange = (page: number) => {
    const newFilters = { ...filters, page };
    setFilters(newFilters);
    loadMovements(newFilters);
  };

  const handlePageSizeChange = (size: number) => {
    const newFilters = { ...filters, size, page: 1 };
    setFilters(newFilters);
    loadMovements(newFilters);
  };

  const onOrderChange = (order: string) => {
    const newFilters = { ...filters, order: order === "none" ? null : order };
    setFilters(newFilters);
    loadMovements(newFilters);
  };

  const onOpenFilterModal = () => {
    setIsOpenFilterModal(true);
  };

  const onCloseFilterModal = () => {
    setIsOpenFilterModal(false);
  };

  const onApplyFilter = (newFilters: MovementFilters) => {
    const updatedFilters = { ...newFilters, page: 1, size: filters.size };
    setFilters(updatedFilters);
    loadMovements(updatedFilters);
    setIsOpenFilterModal(false);
  };

  const onClearFilters = () => {
    const clearedFilters = { ...DEFAULT_FILTERS, size: filters.size };
    setFilters(clearedFilters);
    setSearch("");
    loadMovements(clearedFilters);
  };

  // Solo actúa sobre la página visible: lo seleccionado en otras páginas se
  // conserva. Si la página está a medias, la completa.
  const toggleSelectAll = () => {
    const pageIds = movements.map((m) => m.id);
    const allPageSelected =
      pageIds.length > 0 &&
      pageIds.every((id) => selectedMovements.includes(id));
    setSelectedMovements((prev) =>
      allPageSelected
        ? prev.filter((id) => !pageIds.includes(id))
        : [...prev, ...pageIds.filter((id) => !prev.includes(id))],
    );
  };

  const clearSelection = () => setSelectedMovements([]);

  const toggleMovementSelection = (movementId: number) => {
    setSelectedMovements((prev) =>
      prev.includes(movementId)
        ? prev.filter((id) => id !== movementId)
        : [...prev, movementId],
    );
  };

  const goToAddExpense = () => {
    navigate("/movements/add/expenses");
  };

  const goToAddIncome = () => {
    navigate("/movements/add/income");
  };

  const goToMovementDetail = (id: number) => {
    navigate(`/movements/detail/${id}`);
  };

  const refreshMovements = () => {
    loadMovements(filters);
  };

  const hasActiveFilters = !!(
    filters.type ||
    filters.class ||
    filters.bussines_account ||
    filters.payment_method ||
    filters.start_date ||
    filters.end_date ||
    filters.branches ||
    filters.sale_type?.length
  );

  return {
    movements,
    pagination,
    summary,
    loading,
    error,
    hasActiveFilters,
    search,
    filters,
    isOpenFilterModal,

    movementTypes,
    categories,
    paymentMethods,
    businessAccounts,
    salesChannels,

    selectedMovements,
    clearSelection,

    onSearchChange,
    onOpenFilterModal,
    onCloseFilterModal,
    onApplyFilter,
    onClearFilters,
    onOrderChange,

    onPageChange,
    handlePageSizeChange,

    toggleSelectAll,
    toggleMovementSelection,

    goToAddExpense,
    goToAddIncome,
    goToMovementDetail,

    refreshMovements,
  };
};
