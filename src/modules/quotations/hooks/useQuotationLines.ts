import { useCallback, useState } from "react";
import { toastError } from "@/shared/utils/toastError";
import { fetchQuotationByIdServices } from "../services/Quotations.service";
import {
  QuotationPaymentTotals,
  QuotationServiceApi,
  QuotationsPaginationState,
  ServiceTab,
} from "../types/Quotations.types";

/**
 * Las líneas de UN tipo de una cotización, con su buscador y su paginación.
 * El detalle usa dos: los servicios y los materiales van en tablas distintas.
 */
export const useQuotationLines = (id: number, kind: ServiceTab) => {
  const [services, setServices] = useState<QuotationServiceApi[]>([]);
  const [totals, setTotals] = useState<QuotationPaymentTotals | null>(null);
  const [pagination, setPagination] = useState<QuotationsPaginationState>({
    p_page: 1,
    p_size: 20,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  /**
   * Cuántas líneas de este tipo tiene la cotización, sin contar el buscador:
   * una búsqueda sin resultados no debe esconder la tabla.
   */
  const [lineCount, setLineCount] = useState(0);

  const load = useCallback(
    async (page: number, size: number, searchTerm: string) => {
      if (!id) return;
      setLoading(true);
      try {
        const response = await fetchQuotationByIdServices({
          id,
          search: searchTerm || null,
          page,
          size,
          kind,
        });
        setServices(response.data);
        setTotals(
          response.totals
            ? {
                payable: Number(response.totals.payable) || 0,
                paid: Number(response.totals.paid) || 0,
                pending: Number(response.totals.pending) || 0,
              }
            : null,
        );
        setPagination({
          p_page: response.page.page,
          p_size: response.page.size,
          total: response.page.total,
        });
        if (!searchTerm) setLineCount(response.page.total);
      } finally {
        setLoading(false);
      }
    },
    [id, kind],
  );

  /** Desde la pantalla: el fallo se avisa y lo que había se queda. */
  const loadOrWarn = useCallback(
    (page: number, size: number, searchTerm: string) =>
      load(page, size, searchTerm).catch((error) =>
        toastError(error, "No se pudieron cargar las líneas de la cotización"),
      ),
    [load],
  );

  const reset = useCallback(() => {
    setSearch("");
    return load(1, 20, "");
  }, [load]);

  const onPageChange = useCallback(
    (page: number) => void loadOrWarn(page, pagination.p_size, search),
    [loadOrWarn, pagination.p_size, search],
  );

  const onPageSizeChange = useCallback(
    (size: number) => void loadOrWarn(1, size, search),
    [loadOrWarn, search],
  );

  const onSearchChange = useCallback(
    (value: string) => {
      setSearch(value);
      void loadOrWarn(1, pagination.p_size, value);
    },
    [loadOrWarn, pagination.p_size],
  );

  const refetch = useCallback(
    () => loadOrWarn(pagination.p_page, pagination.p_size, search),
    [loadOrWarn, pagination.p_page, pagination.p_size, search],
  );

  return {
    services,
    totals,
    pagination,
    loading,
    lineCount,
    search,
    reset,
    refetch,
    onPageChange,
    onPageSizeChange,
    onSearchChange,
  };
};

export type QuotationLines = ReturnType<typeof useQuotationLines>;
