import { useSearchParams } from "react-router-dom";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/modules/auth";
import EditorDashboardPage from "@/modules/ecommerce/editor/pages/EditorDashboardPage";
import MediaGalleryPage from "./MediaGalleryPage";

const TABS = [
  { id: "editor", label: "Editor de sitio", code: "ecommerce_editor.list", Page: EditorDashboardPage },
  { id: "medios", label: "Galería de medios", code: "ecommerce_media.list", Page: MediaGalleryPage },
] as const;

// Editor de sitio y Galería de medios en una sola opción del menú. Cada
// pestaña aparece solo con su permiso de siempre y monta la pantalla que ya
// existía. La pestaña activa va en ?tab=; al cambiarla se conservan los demás
// parámetros (el listado del editor usa ?canal=). Solo se monta la activa.
export default function SiteEditorTabsPage() {
  const { permissionCodes } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabs = TABS.filter((tab) => permissionCodes.includes(tab.code));
  const active = tabs.find((tab) => tab.id === searchParams.get("tab")) ?? tabs[0];

  // ProtectedRoute ya exige al menos uno de los dos permisos.
  if (!active) return null;

  const ActivePage = active.Page;

  return (
    <Tabs
      value={active.id}
      onValueChange={(value) =>
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.set("tab", value);
            return next;
          },
          { replace: true },
        )
      }
      className="h-full min-h-0 flex flex-col gap-4"
    >
      <TabsList className="self-start">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.id} value={tab.id}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>

      <div className="flex-1 min-h-0">
        <ActivePage key={active.id} />
      </div>
    </Tabs>
  );
}
