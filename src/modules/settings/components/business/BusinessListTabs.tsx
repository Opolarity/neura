import { TabsContent, TabsTrigger } from "@/components/ui/tabs";
import WarehousesList from "../../pages/warehouses";
import BranchesList from "../../pages/branches";
import PrintTemplatesPage from "@/modules/print-templates/pages/PrintTemplatesPage";
import StockTypePage from "../../pages/StockTypePage";
import { DOCUMENTS_TAB_ID, OPERATIONS_TAB_ID, type BUSINESS_LIST_TABS } from "../../utils/businessTabs";

type ListTab = (typeof BUSINESS_LIST_TABS)[number];

const LIST_PAGES = {
  almacenes: WarehousesList,
  sucursales: BranchesList,
} satisfies Record<ListTab["id"], unknown>;

export function BusinessListTabTriggers({ tabs }: { tabs: readonly ListTab[] }) {
  return tabs.map((tab) => (
    <TabsTrigger key={tab.id} value={tab.id}>
      {tab.label}
    </TabsTrigger>
  ));
}

// Va FUERA del <form> de Negocio: dentro, cualquier botón de la tabla
// dispararía el guardado del formulario.
export function BusinessListTabContents({ tabs }: { tabs: readonly ListTab[] }) {
  return tabs.map((tab) => {
    const Page = LIST_PAGES[tab.id];
    return (
      <TabsContent key={tab.id} value={tab.id} className="mt-4">
        <Page embedded />
      </TabsContent>
    );
  });
}

// Plantillas de impresión al final de la pestaña Documentos. Es un segundo
// TabsContent con el mismo value, fuera del <form>, por el mismo motivo.
export function PrintTemplatesTabContent() {
  return (
    <TabsContent value={DOCUMENTS_TAB_ID} className="mt-6">
      <PrintTemplatesPage embedded />
    </TabsContent>
  );
}

// Tipos de inventario debajo de los campos de la pestaña Operación, también
// como segundo TabsContent fuera del <form>.
export function StockTypesTabContent() {
  return (
    <TabsContent value={OPERATIONS_TAB_ID} className="mt-6">
      <StockTypePage embedded />
    </TabsContent>
  );
}
