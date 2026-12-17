import { useState } from "react";
import { useRowSelection } from "@/shared/components/selection-guard";
import { toast } from "@/shared/hooks/use-toast";
import { toastError } from "@/shared/utils/toastError";
import { processesListApi } from "../services/processes.service";
import { ActiveFilter, ProcessCatalogItem } from "../types/processes.types";
import { generateOperationsMasterExcel } from "../utils/generateOperationsMasterExcel";

interface ExportFilters {
  search: string;
  isActive: ActiveFilter;
  /** Total de filas con los filtros vigentes (de la paginación). */
  total: number;
  /** Los bloques y operaciones de la página visible. */
  items: ProcessCatalogItem[];
}

/**
 * Exportar a Excel el maestro de operaciones (2026-10-23), con los filtros
 * de la pantalla, o solo lo marcado en la tabla. El backend no tiene modo "sin paginar": se pide una única
 * página del tamaño del total, como en Clientes.
 */
export const useOperationsMasterExport = ({ search, isActive, total, items }: ExportFilters) => {
  const [exporting, setExporting] = useState(false);

  const fetchAllFiltered = async (): Promise<ProcessCatalogItem[]> => {
    const response = await processesListApi({
      search: search.trim() || null,
      is_active: isActive,
      page: 1,
      // El total puede ser aún el de la búsqueda anterior.
      size: Math.max(total, 9999),
    });
    return response.data;
  };

  const selection = useRowSelection<ProcessCatalogItem>({
    pageKeys: items.map((item) => item.id),
    total,
    getKey: (item) => item.id,
    fetchAll: fetchAllFiltered,
  });

  const exportToExcel = async () => {
    try {
      setExporting(true);
      const rows = selection.pick(await fetchAllFiltered());

      if (rows.length === 0) {
        toast({
          title: "Sin datos para exportar",
          description: "No hay operaciones que cumplan los filtros aplicados.",
          variant: "info",
        });
        return;
      }

      generateOperationsMasterExcel(rows);
      toast({
        title: "Excel generado",
        description: rows.length === 1 ? "Se exportó 1 fila." : `Se exportaron ${rows.length} filas, entre bloques y operaciones.`,
        variant: "success",
      });
    } catch (error) {
      toastError(error, "No se pudo generar el Excel");
    } finally {
      setExporting(false);
    }
  };

  return { exporting, exportToExcel, selection };
};
