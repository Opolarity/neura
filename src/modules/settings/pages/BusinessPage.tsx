import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/modules/auth";
import BusinessParametersPage from "./BusinessParametersPage";
import { useBusinessTab } from "../hooks/useBusinessTab";
import {
  BusinessListTabContents,
  BusinessListTabTriggers,
  PrintTemplatesTabContent,
} from "../components/business/BusinessListTabs";
import { DOCUMENTS_TAB_ID } from "../utils/businessTabs";

/** Permiso de los datos del negocio (las pestañas del formulario). */
const BUSINESS_CODE = "business_parameters.list";

// Quien entra a Negocio solo por almacenes, sucursales o plantillas no carga
// el formulario del negocio: ve únicamente esas pestañas.
function BusinessListsOnly() {
  const { tab, listTabs, canPrintTemplates, setTab } = useBusinessTab([]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Negocio</h1>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          {canPrintTemplates && <TabsTrigger value={DOCUMENTS_TAB_ID}>Documentos</TabsTrigger>}
          <BusinessListTabTriggers tabs={listTabs} />
        </TabsList>
        {canPrintTemplates && <PrintTemplatesTabContent />}
        <BusinessListTabContents tabs={listTabs} />
      </Tabs>
    </div>
  );
}

export default function BusinessPage() {
  const { permissionCodes } = useAuth();
  return permissionCodes.includes(BUSINESS_CODE) ? <BusinessParametersPage /> : <BusinessListsOnly />;
}
