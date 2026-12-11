import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BadgePercent,
  Banknote,
  Boxes,
  ChevronDown,
  ListFilter,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  SquarePen,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "@/shared/hooks/use-toast";
import { FRANCHISE_MODAL_PARAM, type FranchiseModal } from "../utils/salesDeepLinks";
import { PagosConfirmarModal } from "../components/PagosConfirmarModal";
import { CantidadesConfirmarModal } from "../components/CantidadesConfirmarModal";
import { ErroresDespachoModal } from "../components/ErroresDespachoModal";
import { AjustarPrecioVentaModal } from "../components/AjustarPrecioVentaModal";
import { CreateFranchiseeDialog } from "../components/CreateFranchiseeDialog";
import { RegisterFranchisePaymentDialog } from "../components/RegisterFranchisePaymentDialog";
import { unpaidUnits } from "../utils/franchisePayment";
import { fetchQuantityAdjustments } from "../services/PendingQuantityAdjustments.service";
import FranchiseFilterModal, {
  type FranchiseFilterValues,
} from "../components/FranchiseFilterModal";
import { generateFranchiseProductsExcel } from "../utils/generateFranchiseProductsExcel";
import {
  fetchFranchiseProducts,
  type FranchiseeOption,
  type FranchiseProductRow,
  type FranchiseProductsFilters,
  type FranchisePaymentStatus,
  type FranchiseSalesStatus,
  type FranchiseStockStatus,
  type FranchiseSummary,
} from "../services/FranchiseProducts.service";
import { fetchFranchiseTenants } from "../services/FranchiseStock.service";
import type { FranchiseeTenant } from "../types/FranchiseStock.types";
import type { FranchiseeMultiSelectOption } from "../components/FranchiseeMultiSelect";
import type { CategoryOption } from "@/shared/components/category-selector";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DeselectConfirmDialog,
  SelectionCheckbox,
  SelectionExport,
  useRowSelection,
} from "@/shared/components/selection-guard";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TooltipIconButton } from "@/shared/components/tooltip-icon-button/TooltipIconButton";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SkeletonCell, TableLoadingArea, TableSkeletonRows } from "@/shared/components/table-loading";
import PaginationBar from "@/shared/components/pagination-bar/PaginationBar";
import { PaginationState } from "@/shared/components/pagination/Pagination";
import { toastError } from "@/shared/utils/toastError";
import { cn } from "@/shared/utils/utils";
import { ComponentPermission } from "@/shared/components/component-permission";

// Solo Overtake ajusta precios: las franquicias no entran a este ERP.
const ADJUST_PRICE_CODES = ["sales_franchise.adjust_price"];
const CREATE_FRANCHISEE_CODES = ["sales_franchise.create"];
const PAY_CODES = ["sales_franchise.pay"];

const formatCurrency = (value: number | null): string => {
  if (value === null) return "-";
  return `S/ ${value.toFixed(2)}`;
};

const formatNumber = (value: number | null): string => {
  if (value === null) return "-";
  return new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 }).format(
    value,
  );
};

/** "9" o, si hubo devoluciones del cliente final, "9 (1 dev.)". */
const formatSoldWithReturns = (
  sold: number | null,
  returned: number,
): string =>
  returned > 0
    ? `${formatNumber(sold)} (${formatNumber(returned)} dev.)`
    : formatNumber(sold);

const DEFAULT_PAYMENT_STATUSES: FranchisePaymentStatus[] = [
  "unpaid",
  "partial",
];
const DEFAULT_SALES_STATUS: FranchiseSalesStatus = "with_sales";
const DEFAULT_STOCK_STATUS: FranchiseStockStatus = "all";

const DEFAULT_FILTERS: FranchiseProductsFilters = {
  page: 1,
  size: 20,
  search: undefined,
  franchisee_only: false,
  date_from: undefined,
  date_to: undefined,
  payment_statuses: DEFAULT_PAYMENT_STATUSES,
  sales_status: DEFAULT_SALES_STATUS,
  account_ids: [],
  stock_status: DEFAULT_STOCK_STATUS,
  order_id: undefined,
  category_ids: [],
};

const hasDefaultPaymentStatuses = (
  statuses: FranchisePaymentStatus[] | undefined,
): boolean => {
  if (!statuses || statuses.length !== DEFAULT_PAYMENT_STATUSES.length) {
    return false;
  }
  return DEFAULT_PAYMENT_STATUSES.every((status) => statuses.includes(status));
};

const FranchiseProducts = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<FranchiseProductRow[]>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    p_page: 1,
    p_size: 20,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagosModalOpen, setPagosModalOpen] = useState(false);
  const [cantidadesModalOpen, setCantidadesModalOpen] = useState(false);
  const [erroresModalOpen, setErroresModalOpen] = useState(false);
  const [createFranchiseeOpen, setCreateFranchiseeOpen] = useState(false);
  const [adjustingProduct, setAdjustingProduct] = useState<FranchiseProductRow | null>(null);
  // Diferencias de cantidad que esperan la confirmación del proveedor.
  const [pendingAdjustments, setPendingAdjustments] = useState(0);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [summary, setSummary] = useState<FranchiseSummary | null>(null);
  const [franchisees, setFranchisees] = useState<FranchiseeOption[]>([]);
  // Los tenants del backend de franquiciados: son los únicos que saben el
  // nombre comercial de la tienda y la provincia. El SP del listado solo
  // devuelve la cuenta, así que el filtro los cruza por account_id.
  const [tenants, setTenants] = useState<FranchiseeTenant[]>([]);
  // Los ids filtrados viven en `filters`; acá se guardan los objetos solo para
  // conservar el nombre de cada categoría (el modal y el Excel lo necesitan).
  const [selectedCategories, setSelectedCategories] = useState<CategoryOption[]>(
    [],
  );

  const [filters, setFilters] =
    useState<FranchiseProductsFilters>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState("");

  // Toda línea cargada, por id. La selección guarda solo claves y sobrevive al
  // paginar: aquí se sabe de quién es cada línea marcada sin volver a pedirla.
  const [knownRows, setKnownRows] = useState<Map<number, FranchiseProductRow>>(new Map());
  const rememberRows = useCallback((rows: FranchiseProductRow[]) => {
    setKnownRows((prev) => {
      const next = new Map(prev);
      rows.forEach((row) => next.set(row.id, row));
      return next;
    });
  }, []);

  const loadProducts = useCallback(async (f: FranchiseProductsFilters) => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchFranchiseProducts(f);
      setProducts(result.data);
      rememberRows(result.data);
      setPagination(result.pagination);
      setSummary(result.summary);
      setFranchisees(result.franchisees);
    } catch (err) {
      console.error("Error loading franchise products:", err);
      setError("No se pudo cargar el listado de productos de franquicia.");
    } finally {
      setLoading(false);
    }
  }, [rememberRows]);

  useEffect(() => {
    loadProducts(filters);
  }, []);

  // Las alertas del dashboard llegan con ?modal=cantidades|pagos para abrir
  // directamente esa bandeja. Se quita de la URL al usarlo: recargar o volver
  // atrás no debe abrirla otra vez.
  useEffect(() => {
    const modal = searchParams.get(FRANCHISE_MODAL_PARAM) as FranchiseModal | null;
    if (!modal) return;
    if (modal === "cantidades") setCantidadesModalOpen(true);
    if (modal === "pagos") setPagosModalOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete(FRANCHISE_MODAL_PARAM);
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  // Se cargan aparte del listado y sin bloquearlo: si el puente hacia
  // franquiciados falla, el filtro se queda con el nombre de la cuenta (lo que
  // mostraba antes) en vez de quedarse vacío.
  useEffect(() => {
    fetchFranchiseTenants()
      .then(setTenants)
      .catch((err) => {
        console.error("Error loading franchise tenants:", err);
      });
  }, []);

  // Todas las líneas de los filtros vigentes, no solo la página. El total en
  // pantalla puede ser aún el de la búsqueda anterior: nunca se pide menos de 9999.
  const fetchAllFiltered = () =>
    fetchFranchiseProducts({
      ...filters,
      page: 1,
      size: Math.max(pagination.total, 9999),
    });

  const selection = useRowSelection<FranchiseProductRow>({
    pageKeys: products.map((item) => item.id),
    total: pagination.total,
    getKey: (item) => item.id,
    fetchAll: async () => {
      const { data } = await fetchAllFiltered();
      rememberRows(data);
      return data;
    },
  });

  // La búsqueda se aplica con la lupa o Enter. Con líneas marcadas se pide
  // confirmación, salvo que el texto sea el que ya está aplicado.
  const handleSearch = () => {
    const search = searchInput || undefined;
    const apply = () => {
      const newFilters: FranchiseProductsFilters = { ...filters, search, page: 1 };
      setFilters(newFilters);
      loadProducts(newFilters);
    };
    if (search === filters.search) apply();
    else selection.guard(apply);
  };

  const handlePageChange = (page: number) => {
    const newFilters = { ...filters, page };
    setFilters(newFilters);
    loadProducts(newFilters);
  };

  const handlePageSizeChange = (size: number) => {
    const newFilters = { ...filters, size, page: 1 };
    setFilters(newFilters);
    loadProducts(newFilters);
  };

  const handleRefresh = () => loadProducts(filters);

  // Pago de un franquiciado sin Neura: las líneas marcadas, también las de otras
  // páginas. El botón no sale si hay algo de un franquiciado con Neura, y solo se
  // habilita cuando con lo marcado se puede registrar un pago.
  const [payingRows, setPayingRows] = useState<FranchiseProductRow[] | null>(null);
  const markedRows = [...knownRows.values()].filter((row) => selection.keys.has(row.id));
  const markedWithNeura = markedRows.some((row) => !row.withoutNeura);
  const payableRows = markedRows.filter((row) => unpaidUnits(row) > 0);
  const paymentBlocker = (() => {
    if (markedRows.length === 0) return "Marca los productos que pagó un franquiciado sin Neura.";
    if (new Set(markedRows.map((row) => row.tenantReference)).size > 1)
      return "Marca productos de un solo franquiciado.";
    if (payableRows.length === 0) return "Los productos marcados ya están pagados.";
    return null;
  })();

  const handlePaymentRegistered = () => {
    setPayingRows(null);
    selection.clear();
    handleRefresh();
  };

  // Se recarga: un cliente convertido puede tener ya consignaciones en la lista.
  const handleFranchiseeCreated = () => {
    setCreateFranchiseeOpen(false);
    handleRefresh();
  };

  const handleExportExcel = async () => {
    try {
      setExporting(true);

      const result = await fetchAllFiltered();
      const rows = selection.pick(result.data);

      if (rows.length === 0) {
        toast({ title: "No hay registros para exportar con los filtros aplicados.", variant: "info" });
        return;
      }

      generateFranchiseProductsExcel({
        rows,
        onlySelected: selection.count > 0,
        summary: result.summary,
        filters,
        filterLabels: {
          franchisees: selectedFranchiseeNames,
          categories: selectedCategories
            .map((category) => category.name)
            .join(", "),
        },
      });

      toast({ title: rows.length === 1 ? "1 registro exportado correctamente." : `${rows.length} registros exportados correctamente.`, variant: "success" });
    } catch (err) {
      console.error("Error exporting franchise products:", err);
      toastError(err, "No se pudo generar el Excel. Inténtalo de nuevo.");
    } finally {
      setExporting(false);
    }
  };

  const handleApplyFilters = (values: FranchiseFilterValues) => {
    const newFilters: FranchiseProductsFilters = {
      ...filters,
      date_from: values.dateFrom,
      date_to: values.dateTo,
      payment_statuses: values.paymentStatuses,
      sales_status: values.salesStatus,
      account_ids: values.accountIds,
      stock_status: values.stockStatus,
      order_id: values.orderId,
      category_ids: values.categories.map((category) => category.id),
      page: 1,
    };
    setSelectedCategories(values.categories);
    setFilters(newFilters);
    loadProducts(newFilters);
    setFilterModalOpen(false);
  };

  const handleClearFilters = () => {
    const newFilters: FranchiseProductsFilters = {
      ...filters,
      date_from: undefined,
      date_to: undefined,
      payment_statuses: DEFAULT_PAYMENT_STATUSES,
      sales_status: DEFAULT_SALES_STATUS,
      account_ids: [],
      stock_status: DEFAULT_STOCK_STATUS,
      order_id: undefined,
      category_ids: [],
      page: 1,
    };
    setSelectedCategories([]);
    setFilters(newFilters);
    loadProducts(newFilters);
    setFilterModalOpen(false);
  };

  const hasActiveFilters =
    !!(filters.date_from || filters.date_to) ||
    !hasDefaultPaymentStatuses(filters.payment_statuses) ||
    filters.sales_status !== DEFAULT_SALES_STATUS ||
    !!filters.account_ids?.length ||
    (filters.stock_status ?? DEFAULT_STOCK_STATUS) !== DEFAULT_STOCK_STATUS ||
    !!filters.order_id ||
    !!filters.category_ids?.length;

  const filterValues: FranchiseFilterValues = useMemo(
    () => ({
      dateFrom: filters.date_from,
      dateTo: filters.date_to,
      paymentStatuses: filters.payment_statuses ?? DEFAULT_PAYMENT_STATUSES,
      salesStatus: filters.sales_status ?? DEFAULT_SALES_STATUS,
      accountIds: filters.account_ids ?? [],
      stockStatus: filters.stock_status ?? DEFAULT_STOCK_STATUS,
      orderId: filters.order_id,
      categories: selectedCategories,
    }),
    [filters, selectedCategories],
  );

  // El SP devuelve toda cuenta con consignaciones; el filtro solo lista las que
  // son franquiciadas (las que tienen tenant_reference).
  const franchiseeOptions = useMemo(
    () => franchisees.filter((franchisee) => franchisee.isFranchisee),
    [franchisees],
  );

  /**
   * Opciones del filtro: la cuenta del SP cruzada con su tenant por account_id,
   * la única llave que comparten (el SP lista por account.id y no expone
   * tenant_reference).
   *
   * Sin tenant que cruzar —o si la carga falló— la opción cae en el nombre de
   * la cuenta como etiqueta y sin dueño debajo, que es exactamente lo que se
   * veía antes. `franchiseeOptions` se deja como estaba porque de ahí sale el
   * rótulo del Excel, que no cambia.
   */
  const franchiseeFilterOptions = useMemo<FranchiseeMultiSelectOption[]>(() => {
    const byAccountId = new Map(
      tenants
        .filter((tenant) => tenant.account_id !== null)
        .map((tenant) => [tenant.account_id as number, tenant]),
    );

    return franchiseeOptions.map((franchisee) => {
      const tenant = byAccountId.get(franchisee.id);
      // Sin Neura no hay tenant que cruzar: su código hace de nombre de tienda.
      const storeName =
        tenant?.name?.trim() ||
        (franchisee.withoutNeura ? franchisee.tenantReference : null);

      return {
        id: franchisee.id,
        storeName: storeName || franchisee.name,
        // Si no hay tienda que mostrar arriba, el nombre de la cuenta ya está
        // haciendo de etiqueta: repetirlo debajo sería ruido.
        accountName: storeName ? franchisee.name : null,
        provinceName: tenant?.province_name ?? null,
        withoutNeura: franchisee.withoutNeura,
      };
    });
  }, [franchiseeOptions, tenants]);

  const selectedFranchiseeNames = useMemo(
    () =>
      franchiseeOptions
        .filter((franchisee) => filters.account_ids?.includes(franchisee.id))
        .map((franchisee) => franchisee.name)
        .join(", "),
    [franchiseeOptions, filters.account_ids],
  );

  const totals = useMemo(
    () =>
      products.reduce(
        (acc, item) => {
          acc.quantity += item.quantity;
          acc.sold += item.soldByFranchise ?? 0;
          acc.returned += item.returnedUnits;
          // Neto de promociones. Viene valorizado por evento desde el SP:
          // cada venta a su precio, no precio vigente x cantidad.
          acc.soldAmount += item.soldAmount;
          acc.promoDiscount += item.franchiseDiscount;
          acc.paid += item.paidByFranchise ?? 0;
          acc.total += item.total;
          return acc;
        },
        {
          quantity: 0,
          sold: 0,
          returned: 0,
          soldAmount: 0,
          promoDiscount: 0,
          paid: 0,
          total: 0,
        },
      ),
    [products],
  );

  const loadPendingAdjustments = useCallback(async () => {
    try {
      const { pendingCount } = await fetchQuantityAdjustments({
        status: "pending",
        page: 1,
        size: 1,
      });
      setPendingAdjustments(pendingCount);
    } catch (err) {
      // El contador es informativo: si falla, la bandeja sigue disponible.
      console.error("Error contando cantidades por confirmar:", err);
    }
  }, []);

  useEffect(() => {
    loadPendingAdjustments();
  }, [loadPendingAdjustments]);

  return (
    <div className="h-full min-h-0 flex flex-col gap-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-foreground">
          Productos de franquicia
        </h1>
        <div className="flex flex-wrap gap-2">
          <ComponentPermission codeIn={["franchise_stock.list"]}>
            <Button
              variant="outline"
              onClick={() => navigate("/stock/products/franchise")}
            >
              <Boxes className="mr-2 h-4 w-4" />
              Inventario
            </Button>
          </ComponentPermission>
          <ComponentPermission codeIn={["franchise_price_rules.list"]}>
            <Button
              variant="outline"
              onClick={() => navigate("/sales/products/franchise/price-rules")}
            >
              <BadgePercent className="mr-2 h-4 w-4" />
              Reglas de precios
            </Button>
          </ComponentPermission>
          {/* Las bandejas que esperan una respuesta de Overtake. El contador va
              también en el botón para verlo sin abrir el menú. */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                Por revisar
                {pendingAdjustments > 0 && (
                  <Badge variant="warning" className="ml-2">
                    {pendingAdjustments}
                  </Badge>
                )}
                <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setPagosModalOpen(true)}>
                Pagos por confirmar
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setCantidadesModalOpen(true)}>
                Cantidades por confirmar
                {pendingAdjustments > 0 && (
                  <Badge variant="warning" className="ml-auto">
                    {pendingAdjustments}
                  </Badge>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setErroresModalOpen(true)}>
                Errores de despacho
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ComponentPermission codeIn={CREATE_FRANCHISEE_CODES}>
            <Button onClick={() => setCreateFranchiseeOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Nuevo franquiciado
            </Button>
          </ComponentPermission>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Total enviado", value: summary?.totalSent ?? null },
          // Con filtro de fecha, "vendido" es lo del rango; "pagado" y "por
          // pagar" siguen siendo acumulados de la línea (los pagos no se
          // pueden atribuir a una fecha), así que se rotulan para que nadie
          // los sume contra el vendido del rango.
          {
            label: summary?.dateFilterActive
              ? "Total vendido (en el rango)"
              : "Total vendido",
            value: summary?.totalSold ?? null,
          },
          {
            label: summary?.dateFilterActive
              ? "Total pagado (del rango)"
              : "Total pagado",
            value: summary?.totalPaid ?? null,
          },
          // Crédito de franquicia: saldo de las cuentas CRE del franquiciado
          // (prendas devueltas por el cliente final que ya estaban pagadas).
          // Es global, no depende del rango de fechas, y se descuenta del
          // "por pagar".
          {
            label: "Crédito disponible",
            value: summary?.totalCredit ?? null,
            hint:
              summary && summary.totalUnitsReturned > 0
                ? `${formatNumber(summary.totalUnitsReturned)} unid. devueltas`
                : undefined,
          },
          // vendido − pagado − crédito, nunca negativo: si el crédito supera
          // la deuda, se muestra 0 y el excedente como saldo a favor.
          {
            label: summary?.dateFilterActive
              ? "Total por pagar (del rango)"
              : "Total por pagar",
            value: summary?.totalPending ?? null,
            hint:
              summary && summary.creditSurplus > 0
                ? `Saldo a favor: ${formatCurrency(summary.creditSurplus)}`
                : undefined,
          },
        ].map(({ label, value, hint }) => (
          <Card key={label}>
            <CardContent className="!p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              {loading && summary === null ? (
                <div className="mt-1 h-7 w-32 animate-pulse rounded bg-muted" />
              ) : (
                <>
                  <p className="mt-1 text-2xl font-bold tabular-nums">
                    {value !== null ? formatCurrency(value) : "-"}
                  </p>
                  {hint && (
                    <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="flex flex-col min-h-0 overflow-hidden">
        <CardHeader className="!p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-2">
              <Input
                placeholder="Buscar producto o SKU..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="w-64"
              />
              <Button variant="outline" onClick={handleSearch} aria-label="Buscar">
                <Search className="h-4 w-4" />
              </Button>
            </div>
            <TooltipIconButton
              variant={hasActiveFilters ? "default" : "outline"}
              onClick={() => setFilterModalOpen(true)}
              icon={<ListFilter className="h-4 w-4" />}
              label="Filtrar"
            />
            <TooltipIconButton
              variant="outline"
              onClick={handleRefresh}
              disabled={loading}
              icon={
                loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )
              }
              label="Actualizar"
            />
            <SelectionExport
              selection={selection}
              onExport={handleExportExcel}
              exporting={exporting}
              disabled={loading || pagination.total === 0}
            >
              {/* Quien usa Neura paga desde su propio ERP: con algo suyo marcado no hay pago que registrar. */}
              {!markedWithNeura && (
                <ComponentPermission codeIn={PAY_CODES}>
                  {/* El botón apagado no recibe el cursor: el motivo va en el contenedor. */}
                  <span
                    className={cn(paymentBlocker && "cursor-not-allowed")}
                    title={paymentBlocker ?? undefined}
                  >
                    <Button
                      variant="outline"
                      className="gap-2"
                      onClick={() => setPayingRows(payableRows)}
                      disabled={paymentBlocker !== null}
                    >
                      <Banknote className="h-4 w-4" />
                      Registrar pago
                    </Button>
                  </span>
                </ComponentPermission>
              )}
            </SelectionExport>
          </div>
        </CardHeader>
        <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
          <TableLoadingArea loading={loading} rowCount={products.length} className="h-full">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <SelectionCheckbox selection={selection} label="Seleccionar las líneas de esta página" />
                  </TableHead>
                  <TableHead>Nombre del producto</TableHead>
                  <TableHead>ID de la orden</TableHead>
                  <TableHead className="text-right">Cantidad</TableHead>
                  <TableHead className="text-right">Cantidad vendida</TableHead>
                  <TableHead className="text-right">Dscto. promo</TableHead>
                  <TableHead className="text-right">Monto vendido</TableHead>
                  <TableHead className="text-right">Total pagado</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Franquiciado</TableHead>
                  <ComponentPermission codeIn={ADJUST_PRICE_CODES}>
                    <TableHead>Acciones</TableHead>
                  </ComponentPermission>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && products.length === 0 ? (
                  <TableSkeletonRows rows={pagination.p_size}>
                    <SkeletonCell variant="checkbox" />
                    <SkeletonCell className="w-40" />
                    <SkeletonCell className="w-10" />
                    <SkeletonCell align="right" className="w-10" />
                    <SkeletonCell align="right" className="w-10" />
                    <SkeletonCell align="right" className="w-16" />
                    <SkeletonCell align="right" className="w-16" />
                    <SkeletonCell align="right" className="w-16" />
                    <SkeletonCell align="right" className="w-16" />
                    <SkeletonCell variant="badge" />
                    <ComponentPermission codeIn={ADJUST_PRICE_CODES}>
                      <SkeletonCell variant="actions" count={1} />
                    </ComponentPermission>
                  </TableSkeletonRows>
                ) : error ? (
                  <TableRow>
                    <TableCell
                      colSpan={11}
                      className="py-8 text-center text-destructive"
                    >
                      {error}
                    </TableCell>
                  </TableRow>
                ) : products.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={11}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No hay productos de franquicia con los filtros aplicados.
                    </TableCell>
                  </TableRow>
                ) : (
                  products.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <SelectionCheckbox
                          selection={selection}
                          rowKeys={[item.id]}
                          label={`Seleccionar ${item.productName}, orden ${item.orderId}`}
                        />
                      </TableCell>
                      <TableCell className="min-w-[220px] font-medium">
                        {item.productName}
                      </TableCell>
                      <TableCell>#{item.orderId}</TableCell>
                      <TableCell className="text-right">
                        {formatNumber(item.quantity)}
                        {/* Enviado neto: lo devuelto a Overtake ya está descontado. */}
                        {(item.returnedToSupplier > 0 || item.inTransitToSupplier > 0) && (
                          <div className="whitespace-nowrap text-xs text-muted-foreground">
                            {item.returnedToSupplier > 0 &&
                              `${formatNumber(item.returnedToSupplier)} devueltas`}
                            {item.returnedToSupplier > 0 && item.inTransitToSupplier > 0 && " · "}
                            {item.inTransitToSupplier > 0 &&
                              `${formatNumber(item.inTransitToSupplier)} en tránsito`}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        {formatSoldWithReturns(
                          item.soldByFranchise,
                          item.returnedUnits,
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.franchiseDiscount > 0
                          ? formatCurrency(item.franchiseDiscount)
                          : "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(item.soldAmount)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(item.paidByFranchise)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(item.total)}
                      </TableCell>
                      <TableCell className="min-w-[180px]">
                        {item.franchiseName ?? "-"}
                        {item.withoutNeura && (
                          <div className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground">
                            {item.tenantReference}
                            <Badge variant="outline">Sin Neura</Badge>
                          </div>
                        )}
                      </TableCell>
                      <ComponentPermission codeIn={ADJUST_PRICE_CODES}>
                        <TableCell>
                          {item.isFranchisee && (item.soldByFranchise ?? 0) > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              title="Ajustar precio de venta"
                              onClick={() => setAdjustingProduct(item)}
                            >
                              <SquarePen className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </ComponentPermission>
                    </TableRow>
                  ))
                )}
              </TableBody>
              {products.length > 0 && !error && (
                <TableFooter>
                  <TableRow>
                    <TableCell />
                    <TableCell className="font-semibold">
                      Totales (página)
                    </TableCell>
                    <TableCell />
                    <TableCell className="text-right font-semibold">
                      {formatNumber(totals.quantity)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold">
                      {formatSoldWithReturns(totals.sold, totals.returned)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(totals.promoDiscount)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(totals.soldAmount)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(totals.paid)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(totals.total)}
                    </TableCell>
                    <TableCell />
                    <ComponentPermission codeIn={ADJUST_PRICE_CODES}>
                      <TableCell />
                    </ComponentPermission>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </TableLoadingArea>
        </CardContent>

        <CardFooter className="!p-0">
          <PaginationBar
            pagination={pagination}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </CardFooter>
      </Card>

      <CreateFranchiseeDialog
        open={createFranchiseeOpen}
        onClose={() => setCreateFranchiseeOpen(false)}
        onCreated={handleFranchiseeCreated}
      />

      <RegisterFranchisePaymentDialog
        rows={payingRows}
        onClose={() => setPayingRows(null)}
        onRegistered={handlePaymentRegistered}
      />

      <PagosConfirmarModal
        open={pagosModalOpen}
        onOpenChange={setPagosModalOpen}
      />

      <CantidadesConfirmarModal
        open={cantidadesModalOpen}
        onOpenChange={setCantidadesModalOpen}
        onChanged={loadPendingAdjustments}
      />

      <ErroresDespachoModal
        open={erroresModalOpen}
        onOpenChange={setErroresModalOpen}
      />

      <AjustarPrecioVentaModal
        orderProductId={adjustingProduct?.id ?? null}
        productName={adjustingProduct?.productName ?? ""}
        onClose={() => setAdjustingProduct(null)}
        onAdjusted={handleRefresh}
      />

      <FranchiseFilterModal
        isOpen={filterModalOpen}
        values={filterValues}
        franchisees={franchiseeFilterOptions}
        onClose={() => setFilterModalOpen(false)}
        onApply={(values) => selection.guard(() => handleApplyFilters(values))}
        onClear={() => selection.guard(handleClearFilters)}
      />

      <DeselectConfirmDialog {...selection.dialogProps} />
    </div>
  );
};

export default FranchiseProducts;
