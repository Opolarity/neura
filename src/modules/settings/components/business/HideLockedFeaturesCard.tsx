import { APP_PERMISSIONS_CONFIG, hasLockedRoutes } from "@/app/data/permissions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/modules/auth";
import { useHideLockedFeatures } from "@/shared/components/plan-lock";

const SWITCH_ID = "hide-locked-features";

/**
 * Interruptor para quitar de la vista lo que el plan no incluye. Se aplica al
 * instante, sin el botón Guardar. Solo aparece si el menú tiene algo con
 * candado: un admin cuyo plan no lo trae todo.
 */
export function HideLockedFeaturesCard() {
  const { isAdmin, permissionCodes, lockedPermissions } = useAuth();
  const [hideLocked, setHideLocked] = useHideLockedFeatures();

  if (!isAdmin || !hasLockedRoutes(APP_PERMISSIONS_CONFIG, permissionCodes, lockedPermissions)) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vista del menú</CardTitle>
        <CardDescription>Se aplica al instante y solo en este navegador.</CardDescription>
      </CardHeader>
      <CardContent className="flex items-start justify-between gap-6">
        <div className="space-y-1">
          <Label htmlFor={SWITCH_ID} className="cursor-pointer">
            Ocultar funciones que no incluye tu plan
          </Label>
          <p className="text-xs text-muted-foreground">
            Quita del menú las opciones con candado, para ver solo lo que puedes usar.
          </p>
        </div>
        <Switch id={SWITCH_ID} className="mt-0.5" checked={hideLocked} onCheckedChange={setHideLocked} />
      </CardContent>
    </Card>
  );
}
