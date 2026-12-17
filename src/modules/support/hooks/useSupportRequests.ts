import { useCallback, useEffect, useRef, useState } from "react";
import type { PaginationState } from "@/shared/components/pagination/Pagination";
import { useDebounce } from "@/shared/hooks/useDebounce";
import {
  SupportServiceError,
  type SupportErrorCode,
  type SupportModalFilters,
  type SupportRequestListItem,
  type SupportRequestsFacets,
  type SupportRequestsFilters,
} from "../types/Support.types";
import { getSupportRequests } from "../services/SupportRequests.service";
import { adaptSupportRequestsResponse } from "../adapters/supportRequests.adapter";
import { useSupportRealtime } from "../context/SupportRealtimeProvider";

const DEFAULT_FILTERS: SupportRequestsFilters = {
  page: 1,
  size: 20,
  search: "",
  requestType: null,
  reporterName: null,
  status: null,
  originHost: null,
};

/**
 * Escribir dispara una llamada que cruza dos saltos (edge function del ERP →
 * API de OPOLARITY), así que el debounce no es cosmético.
 */
const SEARCH_DEBOUNCE_MS = 400;

const EMPTY_FACETS: SupportRequestsFacets = {
  reporters: [],
  statuses: [],
  origins: [],
};

/** Hay algún filtro activo (la paginación no cuenta). */
export const hasActiveSupportFilters = (filters: SupportRequestsFilters): boolean =>
  filters.search.trim() !== "" ||
  filters.requestType !== null ||
  filters.reporterName !== null ||
  filters.status !== null ||
  filters.originHost !== null;

interface SupportErrorState {
  message: string;
  code: SupportErrorCode;
}

export function useSupportRequests() {
  const [requests, setRequests] = useState<SupportRequestListItem[]>([]);
  const [facets, setFacets] = useState<SupportRequestsFacets>(EMPTY_FACETS);
  // Arranca en true: la primera carga sale al montar; en false se vería un
  // instante el mensaje de tabla vacía antes del skeleton.
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState<SupportErrorState | null>(null);
  const [filters, setFilters] = useState<SupportRequestsFilters>(DEFAULT_FILTERS);
  // El input responde a cada tecla; lo que viaja a la API es el valor ya
  // debounceado, que es el que vive en `filters`.
  const [searchInput, setSearchInput] = useState(DEFAULT_FILTERS.search);
  const debouncedSearch = useDebounce(searchInput, SEARCH_DEBOUNCE_MS);
  const [pagination, setPagination] = useState<PaginationState>({
    p_page: 1,
    p_size: DEFAULT_FILTERS.size,
    total: 0,
  });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isOpenFilterModal, setIsOpenFilterModal] = useState(false);

  // `silent` (T-997): recarga sin skeleton ni error de pantalla, para cuando
  // llega una respuesta en tiempo real con el listado ya pintado.
  /** id → último mensaje ya leído en el detalle (T-993/T-997). */
  const readOverridesRef = useRef<Record<string, string>>({});

  const load = useCallback(async (currentFilters: SupportRequestsFilters, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await getSupportRequests(currentFilters);
      const {
        requests: items,
        pagination: pag,
        facets: opts,
      } = adaptSupportRequestsResponse(response);
      // Lo que el usuario ya leyó en el detalle gana a una respuesta del
      // listado pedida antes de marcarlo (carrera con la recarga en tiempo real)
      setRequests(
        items.map((item) =>
          item.hasUnread &&
          item.lastMessage &&
          readOverridesRef.current[item.id] === item.lastMessage.id
            ? { ...item, hasUnread: false }
            : item,
        ),
      );
      setPagination(pag);
      // Los facets vienen del total de solicitudes (no de la página ni del
      // filtro activo), así que las opciones no se recortan al filtrar.
      setFacets(opts);
      setErrorState(null);
    } catch (error) {
      console.error("Error loading support requests:", error);
      // Una recarga silenciosa que falla conserva lo que ya se veía
      if (silent) return;
      const err = error as SupportServiceError;
      setRequests([]);
      setPagination({ p_page: 1, p_size: currentFilters.size, total: 0 });
      // Sin toast: el error se muestra dentro de la vista y es reintentable
      setErrorState({
        message: err?.message || "No se pudieron cargar las solicitudes",
        code: err?.code ?? "unknown",
      });
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filters);
  }, [filters, load]);

  // Vuelca el término ya debounceado a los filtros y vuelve a la página 1: la
  // página 3 de un listado sin filtrar no tiene sentido en el filtrado. La
  // guarda de igualdad devuelve el mismo objeto cuando el valor no cambió, y
  // así el efecto de arriba no dispara una carga de más (en el montaje, o al
  // escribir y borrar hasta dejarlo como estaba).
  useEffect(() => {
    setFilters((prev) =>
      prev.search === debouncedSearch
        ? prev
        : { ...prev, search: debouncedSearch, page: 1 },
    );
  }, [debouncedSearch]);

  const onPageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };

  const onPageSizeChange = (size: number) => {
    setFilters((prev) => ({ ...prev, size, page: 1 }));
  };

  const onOpenFilterModal = () => setIsOpenFilterModal(true);

  const onCloseFilterModal = () => setIsOpenFilterModal(false);

  // Los cuatro filtros se aplican de una sola vez, al confirmar el modal, y no
  // select a select: así una consulta cubre todo el cambio en vez de una por
  // campo tocado. Se vuelve a la página 1 — la página 3 del listado sin filtrar
  // no tiene equivalente en el filtrado.
  const onApplyFilter = (next: SupportModalFilters) => {
    setFilters((prev) => ({ ...prev, ...next, page: 1 }));
    setIsOpenFilterModal(false);
  };

  // Se conserva el tamaño de página elegido: solo se limpian los filtros
  const clearFilters = () => {
    // El input también, o el término seguiría escrito sin estar aplicado
    setSearchInput("");
    setFilters((prev) => ({ ...DEFAULT_FILTERS, size: prev.size }));
  };

  const refresh = () => load(filters);

  // T-997: soporte respondió (señal en tiempo real) → recarga silenciosa de la
  // página actual, que trae el has_unread recalculado por el servidor.
  const { subscribe } = useSupportRealtime();
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  useEffect(() => subscribe(() => void load(filtersRef.current, true)), [subscribe, load]);

  // T-993: al leer una solicitud en el detalle, su fila deja de marcarse sin
  // esperar a la próxima carga del listado.
  const markRowRead = useCallback((id: string, lastMessageId: string | null) => {
    if (lastMessageId) readOverridesRef.current[id] = lastMessageId;
    setRequests((prev) =>
      prev.some((r) => r.id === id && r.hasUnread)
        ? prev.map((r) => (r.id === id ? { ...r, hasUnread: false } : r))
        : prev,
    );
  }, []);

  const openNewRequest = () => setDialogOpen(true);

  // El SupportDialog no expone onCreated: se cierra solo tras un envío exitoso
  // (y al cancelar). Refrescamos al cerrarse — un refetch de más al cancelar es
  // más barato que refactorizar el dialog.
  const onDialogOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (!open) load(filters);
  };

  return {
    requests,
    facets,
    loading,
    errorState,
    filters,
    // El valor sin debounce: es lo que se pinta en el input
    search: searchInput,
    hasActiveFilters: hasActiveSupportFilters(filters),
    pagination,
    dialogOpen,
    isOpenFilterModal,
    onSearchChange: setSearchInput,
    onPageChange,
    onPageSizeChange,
    onOpenFilterModal,
    onCloseFilterModal,
    onApplyFilter,
    clearFilters,
    refresh,
    markRowRead,
    openNewRequest,
    onDialogOpenChange,
  };
}
