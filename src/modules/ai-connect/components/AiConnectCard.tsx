import { useState } from "react";
import { ChevronRight, Lock, Sparkles } from "lucide-react";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { PlanLockedPopover } from "@/shared/components/plan-lock";
import type { TenantSubscription } from "@/modules/auth/types";
import { useAiConnections } from "../hooks/useAiConnections";
import { AiConnectDialog } from "./AiConnectDialog";

interface Props {
  /** Clases de color del sidebar (MENU_BUTTON_COLORS), para no duplicarlas aqui. */
  buttonClassName?: string;
  tooltipClassName?: string;
  /**
   * Plan minimo que trae assistant.use, cuando el contratado no lo incluye. Solo
   * llega para un admin (`locked` de sp_get_user_permissions).
   */
  lockedPlan?: TenantSubscription | null;
}

const CARD_CLASSES = "border border-sidebar-border group-data-[collapsible=icon]:border-0";

/**
 * Acceso fijo al pie del sidebar, encima del usuario: conecta el MCP de Neura
 * en Claude o ChatGPT. Con el plan bloqueado se ve igual, con candado, y el
 * clic explica a que plan subir en vez de abrir el modal.
 */
export function AiConnectCard({ lockedPlan, ...props }: Props) {
  return lockedPlan ? <LockedCard plan={lockedPlan} {...props} /> : <ActiveCard {...props} />;
}

function LockedCard({ plan, buttonClassName = "" }: Props & { plan: TenantSubscription }) {
  return (
    <PlanLockedPopover plan={plan}>
      <SidebarMenuButton className={`${CARD_CLASSES} border-dashed ${buttonClassName}`}>
        <Sparkles className="size-4 shrink-0" />
        <span className="flex-1 truncate">Conecta tu IA</span>
        {/* El plan al que hay que subir lo dice el popover. */}
        <Lock className="ml-auto size-4 shrink-0" />
      </SidebarMenuButton>
    </PlanLockedPopover>
  );
}

function ActiveCard({ buttonClassName = "", tooltipClassName }: Props) {
  const [open, setOpen] = useState(false);
  const { connections, error, revoke } = useAiConnections();
  const { state, isMobile } = useSidebar();

  const connected = connections.length > 0;
  const title = connected ? "IA conectada" : "Conecta tu IA";

  return (
    <>
      <SidebarMenuButton
        isActive={open}
        onClick={() => setOpen(true)}
        tooltip={{
          children: title,
          hidden: state !== "collapsed" || isMobile,
          className: tooltipClassName,
        }}
        className={`${CARD_CLASSES} ${buttonClassName}`}
      >
        <span className="relative flex shrink-0">
          <Sparkles className="size-4" />
          {connected && (
            // El punto es estado, no adorno: por eso lleva color.
            <span
              className="absolute -right-1 -top-1 size-2 rounded-full border border-sidebar bg-success"
              aria-label="IA conectada"
            />
          )}
        </span>

        <span className="flex-1 truncate">{title}</span>

        <ChevronRight className="ml-auto size-4 shrink-0" />
      </SidebarMenuButton>

      <AiConnectDialog
        open={open}
        onOpenChange={setOpen}
        connections={connections}
        statusAvailable={!error}
        onRevoke={revoke}
      />
    </>
  );
}
