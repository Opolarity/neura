import { Info } from "lucide-react";
import { APP_PERMISSIONS_CONFIG, hasLockedRoutes } from "@/app/data/permissions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/modules/auth";
import { useHideLockedFeatures } from "@/shared/components/plan-lock";
import { useHideBrands } from "@/shared/hooks/useHideBrands";

interface PreferenceRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const PreferenceRow = ({ id, label, description, checked, onChange }: PreferenceRowProps) => (
  <div className="flex items-center gap-3">
    <div className="flex items-center gap-1.5">
      <Label htmlFor={id} className="cursor-pointer">
        {label}
      </Label>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="shrink-0 cursor-help text-muted-foreground hover:text-foreground"
            aria-label={`Más información: ${label}`}
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs text-xs">{description}</TooltipContent>
      </Tooltip>
    </div>
    <Switch id={id} checked={checked} onCheckedChange={onChange} />
  </div>
);

/**
 * Interruptores para quitar de la vista lo que no se usa. Se aplican al
 * instante, sin el botón Guardar. Cada uno aparece solo si tiene algo que
 * ocultar: el del plan, si hay algo con candado; el de marcas, si el usuario
 * trabaja con productos.
 */
export function ViewPreferencesCard() {
  const { isAdmin, permissionCodes, lockedPermissions } = useAuth();
  const [hideLocked, setHideLocked] = useHideLockedFeatures();
  const [hideBrands, setHideBrands] = useHideBrands();

  const hasLocked =
    isAdmin &&
    hasLockedRoutes(APP_PERMISSIONS_CONFIG, permissionCodes, lockedPermissions);
  const hasBrands = permissionCodes.some(
    (code) => code.startsWith("product_brands.") || code.startsWith("products."),
  );

  if (!hasLocked && !hasBrands) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Preferencias de vista</CardTitle>
        <CardDescription>Se aplican al instante y solo en este navegador.</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {hasLocked && (
          <PreferenceRow
            id="hide-locked-features"
            label="Ocultar funciones que no incluye tu plan"
            description="Quita del menú las opciones con candado, para ver solo lo que puedes usar."
            checked={hideLocked}
            onChange={setHideLocked}
          />
        )}
        {hasBrands && (
          <PreferenceRow
            id="hide-brands"
            label="Ocultar el módulo Marcas"
            description="Deja de mostrarse en productos, cambios masivos, filtros, descuentos y reportes. No se borra ninguna marca."
            checked={hideBrands}
            onChange={setHideBrands}
          />
        )}
      </CardContent>
    </Card>
  );
}
