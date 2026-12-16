import { APP_PERMISSIONS_CONFIG, hasLockedRoutes } from "@/app/data/permissions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
  <div className="flex items-start justify-between gap-6">
    <div className="space-y-1">
      <Label htmlFor={id} className="cursor-pointer">
        {label}
      </Label>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
    <Switch id={id} className="mt-0.5" checked={checked} onCheckedChange={onChange} />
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
      <CardContent className="space-y-6">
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
