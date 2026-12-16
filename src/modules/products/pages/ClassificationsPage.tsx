import { useSearchParams } from "react-router-dom";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/modules/auth";
import { CLASSIFICATION_TABS, type ClassificationTab } from "../utils/classifications";
import Categories from "./CategoriesPage";
import TagsPage from "./TagsPage";
import BrandsPage from "./BrandsPage";
import Attributes from "./AttributesPage";
import { useHideBrands } from "@/shared/hooks/useHideBrands";

const TAB_PAGES = {
  categorias: Categories,
  etiquetas: TagsPage,
  marcas: BrandsPage,
  atributos: Attributes,
} satisfies Record<ClassificationTab, unknown>;

// Categorías, etiquetas, marcas y atributos en una sola opción del menú. La
// pestaña activa va en la URL (?tab=) para poder recargar o compartir el
// enlace. Solo se monta la página de la pestaña activa.
export default function ClassificationsPage() {
  const { permissionCodes } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [hideBrands] = useHideBrands();

  const allowedTabs = CLASSIFICATION_TABS.filter((tab) => permissionCodes.includes(tab.code));
  const visibleTabs = allowedTabs.filter((tab) => !hideBrands || tab.key !== "marcas");
  // Quien solo tiene Marcas la sigue viendo: si no, la pantalla saldría vacía.
  const tabs = visibleTabs.length > 0 ? visibleTabs : allowedTabs;
  const requested = searchParams.get("tab");
  const active = tabs.find((tab) => tab.key === requested) ?? tabs[0];

  // ProtectedRoute ya exige al menos uno de los cuatro permisos.
  if (!active) return null;

  const ActivePage = TAB_PAGES[active.key];

  const tabsList = (
    <TabsList>
      {tabs.map((tab) => (
        <TabsTrigger key={tab.key} value={tab.key}>
          {tab.label}
        </TabsTrigger>
      ))}
    </TabsList>
  );

  return (
    <div className="h-full min-h-0 flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-foreground">Clasificaciones</h1>

      <Tabs
        value={active.key}
        onValueChange={(value) => setSearchParams({ tab: value }, { replace: true })}
        className="flex-1 min-h-0"
      >
        <ActivePage key={active.key} leading={tabsList} />
      </Tabs>
    </div>
  );
}
