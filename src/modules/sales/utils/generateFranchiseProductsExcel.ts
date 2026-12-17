import * as XLSX from "xlsx";
import { getTodayDate } from "@/shared/utils/date";
import type {
  FranchisePaymentStatus,
  FranchiseProductRow,
  FranchiseProductsFilters,
  FranchiseSalesStatus,
  FranchiseStockStatus,
  FranchiseSummary,
} from "../services/FranchiseProducts.service";

const PAYMENT_STATUS_LABELS: Record<FranchisePaymentStatus, string> = {
  paid: "Pagado",
  unpaid: "Sin pagar",
  partial: "Pagado parcialmente",
};

const SALES_STATUS_LABELS: Record<FranchiseSalesStatus, string> = {
  all: "Todos",
  with_sales: "Con ventas",
  without_sales: "Sin ventas",
};

const STOCK_STATUS_LABELS: Record<FranchiseStockStatus, string> = {
  all: "Todos",
  pending: "Con stock en tienda",
  settled: "Vendido completo",
};

const formatFilterDate = (value: string | undefined): string =>
  value || "Sin filtro";

const getPaymentStatusesLabel = (
  statuses: FranchisePaymentStatus[] | undefined,
): string => {
  if (!statuses) return "Sin filtro";
  if (statuses.length === 0) return "Sin filtro";
  if (statuses.length === Object.keys(PAYMENT_STATUS_LABELS).length) {
    return "Todos";
  }

  return statuses.map((status) => PAYMENT_STATUS_LABELS[status]).join(", ");
};

const getSalesStatusLabel = (
  status: FranchiseSalesStatus | undefined,
): string => {
  if (!status) return "Sin filtro";
  return SALES_STATUS_LABELS[status];
};

const getStockStatusLabel = (
  status: FranchiseStockStatus | undefined,
): string => {
  if (!status) return "Sin filtro";
  return STOCK_STATUS_LABELS[status];
};

const roundMoney = (value: number): number => Number(value.toFixed(2));

/** Celda de la hoja; `null` deja el hueco sin celda (fila de totales). */
type SheetCell = string | number | null;

export interface FranchiseProductsExcelData {
  rows: FranchiseProductRow[];
  summary: FranchiseSummary;
  filters: FranchiseProductsFilters;
  /**
   * Nombres de lo que en `filters` viaja como ids, para rotular los filtros
   * aplicados con algo legible.
   */
  filterLabels?: {
    franchisees?: string;
    categories?: string;
  };
  /**
   * `rows` son solo las líneas marcadas en la tabla. El bloque de montos no
   * sale: es de todo lo filtrado y el crédito es de la cuenta, no de una línea.
   * Los montos de lo marcado quedan en la fila TOTAL.
   */
  onlySelected?: boolean;
}

export function generateFranchiseProductsExcel({
  rows,
  summary,
  filters,
  filterLabels,
  onlySelected = false,
}: FranchiseProductsExcelData): void {
  const filterRows = [
    ["Filtros aplicados"],
    ["Franquiciado", filterLabels?.franchisees || "Todos"],
    ["Fecha de venta desde", formatFilterDate(filters.date_from)],
    ["Fecha de venta hasta", formatFilterDate(filters.date_to)],
    ["Estado de pago", getPaymentStatusesLabel(filters.payment_statuses)],
    ["Estado de venta", getSalesStatusLabel(filters.sales_status)],
    ["Stock en tienda", getStockStatusLabel(filters.stock_status)],
    ["N° de orden", filters.order_id ? `#${filters.order_id}` : "Todas"],
    ["Categoría", filterLabels?.categories || "Todas"],
    ...(onlySelected ? [["Registros", `Solo los seleccionados (${rows.length})`]] : []),
    [],
  ];

  // "Total de venta (inicial)" es todo lo enviado en consignación valorizado al
  // precio de la orden de Overtake, antes de descuentos. Con filtro de fecha,
  // pagado y por pagar son DEL RANGO: el pagado de cada línea se atribuye a
  // sus ventas más antiguas primero (FIFO en el SP), igual que liquida el
  // sistema del franquiciado. El crédito disponible (prendas devueltas que ya
  // estaban pagadas) es global y ya viene restado del "por pagar"; si sobra,
  // el excedente sale como saldo a favor.
  const summaryRows: SheetCell[][] = onlySelected ? [] : [
    ["Montos"],
    ["Total de venta (inicial)", roundMoney(summary.totalSent)],
    ["Dscto. promociones", roundMoney(summary.totalPromoDiscount)],
    [
      summary.dateFilterActive ? "Total pagado (del rango)" : "Total pagado",
      roundMoney(summary.totalPaid),
    ],
    ["Crédito disponible", roundMoney(summary.totalCredit)],
    [
      summary.dateFilterActive
        ? "Total por pagar (del rango)"
        : "Total por pagar",
      roundMoney(summary.totalPending),
    ],
    ["Saldo a favor", roundMoney(summary.creditSurplus)],
    ["Unidades devueltas", summary.totalUnitsReturned],
    [],
    [],
  ];
  // Filas de montos (S/) dentro del bloque: todas menos el título y las
  // unidades devueltas.
  const MONEY_SUMMARY_ROWS = 6;

  const headerRow = [
    "Nombre del producto",
    "Id orden (overtake)",
    "ID orden (franquiciado)",
    "Vendido por franquiciado",
    "Devueltas",
    "Precio unitario",
    "Descuento",
    "Monto Desc.",
    "Pagado",
    "Total (por pagar)",
    "Franquiciado",
  ];

  let totalDiscount = 0;
  let totalPaid = 0;
  let totalDue = 0;

  const dataRows: SheetCell[][] = rows.map((item) => {
    const sold = item.soldByFranchise ?? 0;
    // Monto vendido de la línea, neto de promociones. Valorizado por evento
    // desde el SP: cada venta conserva su precio.
    const soldAmount = item.soldAmount;
    // Con filtro de fecha el pagado es el atribuido a las ventas del rango
    // (FIFO en el SP); sin filtro, el acumulado de la línea. Así la columna
    // cuadra con el bloque de montos de arriba en ambos casos.
    const paid = summary.dateFilterActive
      ? item.paidInRange
      : (item.paidByFranchise ?? 0);
    // Lo que falta pagar de esta línea. Nunca negativo: un pago de más queda
    // saldado en 0 y no resta deuda de otras líneas.
    const due = Math.max(0, soldAmount - paid);
    totalDiscount += item.franchiseDiscount;
    totalPaid += paid;
    totalDue += due;

    return [
      item.productName,
      item.orderId,
      // Una línea puede tener varias ventas reportadas por el franquiciado.
      item.franchiseOrderIds.join(", ") || "-",
      sold,
      // Unidades devueltas por el cliente final; `sold` ya viene neto.
      item.returnedUnits,
      roundMoney(item.productPrice),
      item.promoNames.join(", ") || null,
      roundMoney(item.franchiseDiscount),
      roundMoney(paid),
      roundMoney(due),
      item.franchiseName ?? "-",
    ];
  });

  // Sin selección, el export pide todas las páginas de una: estos totales son
  // los del reporte completo y cuadran con el bloque de montos.
  const totalRow: SheetCell[] = [
    "TOTAL",
    null,
    null,
    null,
    null,
    null,
    null,
    roundMoney(totalDiscount),
    roundMoney(totalPaid),
    roundMoney(totalDue),
    null,
  ];

  const wsData: SheetCell[][] = [
    ...filterRows,
    ...summaryRows,
    headerRow,
    ...dataRows,
    totalRow,
  ];
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  ws["!cols"] = [
    { wch: 36 },
    { wch: 18 },
    { wch: 22 },
    { wch: 22.5 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 16 },
    { wch: 28 },
  ];

  const range = XLSX.utils.decode_range(ws["!ref"] ?? "A1:K1");
  for (let row = range.s.r; row <= range.e.r; row += 1) {
    for (let col = range.s.c; col <= range.e.c; col += 1) {
      const cell = ws[XLSX.utils.encode_cell({ r: row, c: col })];
      if (!cell || typeof cell.v !== "number") continue;

      // Las filas de filtros son todas texto: solo se formatean los montos.
      if (
        summaryRows.length > 0 &&
        row >= filterRows.length + 1 &&
        row <= filterRows.length + MONEY_SUMMARY_ROWS &&
        col === 1
      ) {
        cell.z = '"S/ "#,##0.00';
      }

      if (row > filterRows.length + summaryRows.length) {
        // Precio unitario, Monto Desc., Pagado y Total (por pagar).
        if ([5, 7, 8, 9].includes(col)) cell.z = '"S/ "#,##0.00';
        // Vendido por franquiciado y Devueltas.
        if (col === 3 || col === 4) cell.z = "#,##0.##";
      }
    }
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Ventas Franquiciados");

  // El dia del nombre del archivo es el de LIMA. toISOString() da el dia UTC,
  // asi que a partir de las 19:00 el export salia fechado manana.
  const today = getTodayDate();
  XLSX.writeFile(wb, `ventas-franquiciados-${today}.xlsx`);
}
