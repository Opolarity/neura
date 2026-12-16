import type { ReactNode } from "react";
import { Lock } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { TenantSubscription } from "@/modules/auth/types";
import { cn } from "@/shared/utils/utils";

import { planLockedMessage } from "./planLockedMessage";

// Funciones que el plan del tenant no incluye. Solo las ve un admin (ver
// `locked` en sp_get_user_permissions) y son puramente visuales: el backend
// las sigue rechazando aunque alguien llegue a ellas.

/**
 * Solo el candado: el plan al que hay que pasarse lo dice el aviso al hacer
 * clic, así que en el sidebar no se repite.
 */
export function PlanLockIcon({ className }: { className?: string }) {
  return <Lock className={cn("ml-auto h-3.5 w-3.5 shrink-0", className)} aria-hidden="true" />;
}

/**
 * Envuelve el botón de un ítem bloqueado: al hacer clic abre el aviso en vez
 * de navegar. Popover y no Tooltip: el tooltip solo responde al hover y en
 * táctil no se vería nunca.
 */
export function PlanLockedPopover({
  plan,
  children,
  side = "right",
}: {
  plan: TenantSubscription;
  children: ReactNode;
  side?: "right" | "bottom";
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side={side}
        align="start"
        sideOffset={8}
        className="w-64 border-white/10 bg-sidebar p-3 text-sm text-white shadow-2xl shadow-black/50"
      >
        {planLockedMessage(plan)}
      </PopoverContent>
    </Popover>
  );
}

/** Pantalla para quien entra por URL a una ruta que su plan no incluye. */
export function PlanLockedPage({ plan }: { plan: TenantSubscription }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-bold text-foreground">Función no incluida en tu plan</h1>
      <p className="text-muted-foreground">{planLockedMessage(plan)}</p>
    </div>
  );
}
