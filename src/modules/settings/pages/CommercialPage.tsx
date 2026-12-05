import { useSearchParams } from "react-router-dom";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/modules/auth";
import Shipping from "@/modules/sales/pages/Shipping";
import PriceListPage from "./PriceListPage";
import PaymentMethodsList from "./PaymentMethodsList";
import BusinessAccountPage from "./BusinessAccountPage";
import OrderChannelTypesList from "./OrderChannelTypesList";
import { COMMERCIAL_TABS, type CommercialTabId } from "../utils/commercialTabs";

const TAB_PAGES = {
  precios: PriceListPage,
  envios: Shipping,
  "metodos-pago": PaymentMethodsList,
  cuentas: BusinessAccountPage,
  canales: OrderChannelTypesList,
} satisfies Record<CommercialTabId, unknown>;

// Precios, envíos, métodos de pago, cuentas de negocio y canales de venta en
// una sola opción del menú. Cada pestaña aparece solo con su permiso de
// siempre y monta la pantalla que ya existía, con su propio título y acciones.
// La pestaña activa va en ?tab=; solo se monta la activa.
export default function CommercialPage() {
  const { permissionCodes } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabs = COMMERCIAL_TABS.filter((tab) => permissionCodes.includes(tab.code));
  const active = tabs.find((tab) => tab.id === searchParams.get("tab")) ?? tabs[0];

  // ProtectedRoute ya exige al menos uno de los cinco permisos.
  if (!active) return null;

  const ActivePage = TAB_PAGES[active.id];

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
