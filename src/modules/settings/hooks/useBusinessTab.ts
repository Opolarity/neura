import { useSearchParams } from "react-router-dom";

import { useAuth } from "@/modules/auth";
import {
  BUSINESS_LIST_TABS,
  DOCUMENTS_TAB_ID,
  OPERATIONS_TAB_ID,
  PRINT_TEMPLATES_CODE,
  STOCK_TYPES_CODE,
} from "../utils/businessTabs";

/**
 * Pestaña activa de Negocio, guardada en ?tab= para que las rutas viejas
 * (/settings/warehouses, /settings/branches) y el "volver" de crear/editar
 * abran la pestaña correcta. `sectionIds` son las pestañas del formulario;
 * sin ellas (usuario sin permiso de Negocio) quedan Documentos solo con las
 * plantillas de impresión y Operación solo con los tipos de inventario, si
 * los puede ver.
 */
export function useBusinessTab(sectionIds: readonly string[]) {
  const { permissionCodes } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const listTabs = BUSINESS_LIST_TABS.filter((tab) => permissionCodes.includes(tab.code));
  const canPrintTemplates = permissionCodes.includes(PRINT_TEMPLATES_CODE);
  const canStockTypes = permissionCodes.includes(STOCK_TYPES_CODE);
  const formIds =
    sectionIds.length > 0
      ? sectionIds
      : [
          ...(canPrintTemplates ? [DOCUMENTS_TAB_ID] : []),
          ...(canStockTypes ? [OPERATIONS_TAB_ID] : []),
        ];
  const validIds = [...formIds, ...listTabs.map((tab) => tab.id)];
  const requested = searchParams.get("tab");
  const tab = requested && validIds.includes(requested) ? requested : validIds[0];

  return {
    tab,
    listTabs,
    canPrintTemplates,
    canStockTypes,
    isListTab: listTabs.some((listTab) => listTab.id === tab),
    setTab: (value: string) => setSearchParams({ tab: value }, { replace: true }),
  };
}
