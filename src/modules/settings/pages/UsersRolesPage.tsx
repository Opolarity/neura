import { useSearchParams } from "react-router-dom";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/modules/auth";
import UsersList from "./UsersList";
import RolesList from "./RolesList";

const TABS = [
  { id: "usuarios", label: "Usuarios", code: "users.list", Page: UsersList },
  { id: "roles", label: "Roles", code: "roles.list", Page: RolesList },
] as const;

// Usuarios y roles en una sola opción del menú. Cada pestaña aparece solo con
// su permiso de siempre y monta la pantalla que ya existía, con su título y
// su botón de crear. La pestaña activa va en ?tab= (/settings/roles redirige
// a ?tab=roles); solo se monta la activa.
export default function UsersRolesPage() {
  const { permissionCodes } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabs = TABS.filter((tab) => permissionCodes.includes(tab.code));
  const active = tabs.find((tab) => tab.id === searchParams.get("tab")) ?? tabs[0];

  // ProtectedRoute ya exige users.list o roles.list.
  if (!active) return null;

  const ActivePage = active.Page;

  return (
    <Tabs
      value={active.id}
      onValueChange={(value) => setSearchParams({ tab: value }, { replace: true })}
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
