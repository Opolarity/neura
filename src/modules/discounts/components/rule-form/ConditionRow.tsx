import { ChevronsUpDown, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useActivePaymentMethods } from "@/modules/settings/hooks/usePaymentMethods";
import { useCustomerLevels } from "@/modules/customers/hooks/useCustomerLevels";
import { formatCustomerLevelRange } from "@/modules/customers/adapters/customerLevels.adapter";
import type { Condition, ConditionType } from "../../types/priceRule.types";
import {
  CONDITION_TYPE_LABELS,
  DEFAULT_INCLUDE_DESCENDANTS,
} from "../../types/priceRule.types";
import { ProductReferenceField } from "./ProductReferenceField";
import { CategoryReferenceField } from "./CategoryReferenceField";
import { TagReferenceField } from "./TagReferenceField";
import { useHideBrands } from "@/shared/hooks/useHideBrands";

const PaymentMethodSelect = ({
  condition,
  updateField,
}: {
  condition: Condition;
  updateField: (key: string, value: unknown) => void;
}) => {
  const { paymentMethods, loading } = useActivePaymentMethods();
  const selectedCodes: string[] = (condition as any).payment_method_codes ?? [];

  const toggleCode = (code: string) => {
    const next = selectedCodes.includes(code)
      ? selectedCodes.filter((c) => c !== code)
      : [...selectedCodes, code];
    updateField("payment_method_codes", next);
  };

  return (
    <div className="space-y-1 flex-1">
      <Label className="text-xs">Métodos de pago</Label>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="w-full justify-between font-normal"
            disabled={loading}
          >
            {selectedCodes.length > 0 ? (
              <div className="flex gap-1 flex-wrap">
                {selectedCodes.map((code) => {
                  const pm = paymentMethods.find((p) => p.code === code);
                  return (
                    <Badge key={code} variant="secondary" className="text-xs">
                      {pm?.name ?? code}
                    </Badge>
                  );
                })}
              </div>
            ) : (
              <span className="text-muted-foreground">
                {loading ? "Cargando..." : "Seleccionar métodos de pago"}
              </span>
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[300px] p-0" align="start">
          <Command>
            <CommandInput placeholder="Buscar método de pago..." />
            <CommandList>
              <CommandEmpty>No se encontraron métodos de pago</CommandEmpty>
              <CommandGroup>
                {paymentMethods
                  .filter((pm) => pm.code)
                  .map((pm) => (
                    <CommandItem
                      key={pm.id}
                      onSelect={() => toggleCode(pm.code!)}
                    >
                      <Checkbox
                        checked={selectedCodes.includes(pm.code!)}
                        className="mr-2"
                      />
                      <span>{pm.name}</span>
                      {pm.code && (
                        <span className="ml-auto text-xs text-muted-foreground">
                          {pm.code}
                        </span>
                      )}
                    </CommandItem>
                  ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
};

// Niveles de "Niveles OVTK Crew" (customer_levels). La condición guarda sus ids;
// el motor aplica la regla si el nivel actual del cliente está entre ellos.
const CustomerLevelSelect = ({
  condition,
  updateField,
}: {
  condition: Condition;
  updateField: (key: string, value: unknown) => void;
}) => {
  const { levels, isLoading } = useCustomerLevels();
  const selectedIds: number[] = (condition as any).level_ids ?? [];
  const activeLevels = levels.filter((l) => l.active);

  const toggleId = (id: number) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((x) => x !== id)
      : [...selectedIds, id];
    updateField("level_ids", next);
  };

  return (
    <div className="space-y-1 flex-1">
      <Label className="text-xs">Niveles</Label>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="w-full justify-between font-normal"
            disabled={isLoading}
          >
            {selectedIds.length > 0 ? (
              <div className="flex gap-1 flex-wrap">
                {selectedIds.map((id) => {
                  const level = levels.find((l) => l.id === id);
                  return (
                    <Badge key={id} variant="secondary" className="text-xs">
                      {level ? `${level.name}${level.active ? "" : " (inactivo)"}` : `Nivel #${id}`}
                    </Badge>
                  );
                })}
              </div>
            ) : (
              <span className="text-muted-foreground">
                {isLoading ? "Cargando..." : "Seleccionar niveles"}
              </span>
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[300px] p-0" align="start">
          <Command>
            <CommandInput placeholder="Buscar nivel..." />
            <CommandList>
              <CommandEmpty>No se encontraron niveles</CommandEmpty>
              <CommandGroup>
                {activeLevels.map((level) => (
                  <CommandItem
                    key={level.id}
                    value={level.name}
                    onSelect={() => toggleId(level.id)}
                  >
                    <Checkbox
                      checked={selectedIds.includes(level.id)}
                      className="mr-2"
                    />
                    <div className="flex flex-col">
                      <span>{level.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatCustomerLevelRange(level)} puntos
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
};

interface ConditionRowProps {
  condition: Condition;
  onChange: (condition: Condition) => void;
  onRemove: () => void;
}

export const ConditionRow = ({ condition, onChange, onRemove }: ConditionRowProps) => {
  const [hideBrands] = useHideBrands();
  const handleTypeChange = (type: ConditionType) => {
    // Reset condition fields when type changes
    const base: Record<string, unknown> = { type };
    switch (type) {
      case "cart_subtotal":
        Object.assign(base, { operator: "gte", value: 0 });
        break;
      case "product_in_cart":
        Object.assign(base, { product_ids: [], min_quantity: 1 });
        break;
      case "variation_in_cart":
        Object.assign(base, { variation_ids: [], min_quantity: 1 });
        break;
      case "category_in_cart":
        Object.assign(base, {
          category_ids: [],
          min_quantity: 1,
          include_descendants: DEFAULT_INCLUDE_DESCENDANTS,
        });
        break;
      case "brand_in_cart":
        Object.assign(base, { brand_ids: [], min_quantity: 1 });
        break;
      case "tag_in_cart":
        Object.assign(base, { tag_ids: [], min_quantity: 1 });
        break;
      case "min_total_quantity":
        Object.assign(base, { value: 1 });
        break;
      case "min_category_quantity":
        Object.assign(base, {
          category_ids: [],
          value: 1,
          include_descendants: DEFAULT_INCLUDE_DESCENDANTS,
        });
        break;
      case "customer_level":
        Object.assign(base, { level_ids: [] });
        break;
      case "payment_method":
        Object.assign(base, { payment_method_codes: [] });
        break;
      case "customer_birthday":
        Object.assign(base, { days_before: 0, days_after: 7 });
        break;
      case "date_range":
        Object.assign(base, { from: "", to: "" });
        break;
      // new_customer no lleva campos extra
    }
    onChange(base as Condition);
  };

  const updateField = (key: string, value: unknown) => {
    onChange({ ...condition, [key]: value } as Condition);
  };

  const renderFields = () => {
    switch (condition.type) {
      case "cart_subtotal":
        return (
          <div className="flex gap-2 items-end">
            <div className="space-y-1">
              <Label className="text-xs">Operador</Label>
              <Select
                value={(condition as any).operator || "gte"}
                onValueChange={(val) => updateField("operator", val)}
              >
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gte">Mayor o igual</SelectItem>
                  <SelectItem value="lte">Menor o igual</SelectItem>
                  <SelectItem value="between">Entre</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Valor</Label>
              <Input
                type="number"
                className="w-[120px]"
                value={(condition as any).value ?? 0}
                onChange={(e) => updateField("value", parseFloat(e.target.value) || 0)}
              />
            </div>
            {(condition as any).operator === "between" && (
              <div className="space-y-1">
                <Label className="text-xs">Valor 2</Label>
                <Input
                  type="number"
                  className="w-[120px]"
                  value={(condition as any).value2 ?? 0}
                  onChange={(e) => updateField("value2", parseFloat(e.target.value) || 0)}
                />
              </div>
            )}
          </div>
        );

      case "product_in_cart":
        return (
          <div className="flex gap-2 items-end">
            <ProductReferenceField
              className="flex-1"
              mode="product"
              label="Productos"
              ids={(condition as any).product_ids ?? []}
              onChangeIds={(ids) => updateField("product_ids", ids)}
            />
            <div className="space-y-1">
              <Label className="text-xs">Cant. mín.</Label>
              <Input
                type="number"
                className="w-[100px]"
                value={(condition as any).min_quantity ?? 1}
                onChange={(e) => updateField("min_quantity", parseInt(e.target.value) || 1)}
              />
            </div>
          </div>
        );

      case "variation_in_cart":
        return (
          <div className="flex gap-2 items-end">
            <ProductReferenceField
              className="flex-1"
              mode="variation"
              label="Variaciones"
              ids={(condition as any).variation_ids ?? []}
              onChangeIds={(ids) => updateField("variation_ids", ids)}
            />
            <div className="space-y-1">
              <Label className="text-xs">Cant. mín.</Label>
              <Input
                type="number"
                className="w-[100px]"
                value={(condition as any).min_quantity ?? 1}
                onChange={(e) => updateField("min_quantity", parseInt(e.target.value) || 1)}
              />
            </div>
          </div>
        );

      case "category_in_cart":
        return (
          <div className="flex gap-2 items-end flex-wrap">
            <CategoryReferenceField
              className="flex-1 min-w-[200px]"
              label="Categorías"
              ids={(condition as any).category_ids ?? []}
              onChangeIds={(ids) => updateField("category_ids", ids)}
            />
            <div className="space-y-1">
              <Label className="text-xs">Cant. mín.</Label>
              <Input
                type="number"
                className="w-[100px]"
                value={(condition as any).min_quantity ?? 1}
                onChange={(e) => updateField("min_quantity", parseInt(e.target.value) || 1)}
              />
            </div>
            <div className="flex items-center gap-2 pt-5">
              <Switch
                checked={
                  (condition as any).include_descendants ??
                  DEFAULT_INCLUDE_DESCENDANTS
                }
                onCheckedChange={(val) => updateField("include_descendants", val)}
              />
              <Label className="text-xs">Incluir subcategorías</Label>
            </div>
          </div>
        );

      case "brand_in_cart":
        return (
          <div className="flex gap-2 items-end flex-wrap">
            <TagReferenceField
              className="flex-1 min-w-[200px]"
              kind="brand"
              label="Marcas"
              ids={(condition as any).brand_ids ?? []}
              onChangeIds={(ids) => updateField("brand_ids", ids)}
            />
            <div className="space-y-1">
              <Label className="text-xs">Cant. mín.</Label>
              <Input
                type="number"
                className="w-[100px]"
                value={(condition as any).min_quantity ?? 1}
                onChange={(e) => updateField("min_quantity", parseInt(e.target.value) || 1)}
              />
            </div>
          </div>
        );

      case "tag_in_cart":
        return (
          <div className="flex gap-2 items-end flex-wrap">
            <TagReferenceField
              className="flex-1 min-w-[200px]"
              kind="tag"
              label="Etiquetas"
              ids={(condition as any).tag_ids ?? []}
              onChangeIds={(ids) => updateField("tag_ids", ids)}
            />
            <div className="space-y-1">
              <Label className="text-xs">Cant. mín.</Label>
              <Input
                type="number"
                className="w-[100px]"
                value={(condition as any).min_quantity ?? 1}
                onChange={(e) => updateField("min_quantity", parseInt(e.target.value) || 1)}
              />
            </div>
          </div>
        );

      case "min_total_quantity":
        return (
          <div className="space-y-1">
            <Label className="text-xs">Cantidad mínima</Label>
            <Input
              type="number"
              className="w-[120px]"
              value={(condition as any).value ?? 1}
              onChange={(e) => updateField("value", parseInt(e.target.value) || 1)}
            />
          </div>
        );

      case "min_category_quantity":
        return (
          <div className="flex gap-2 items-end flex-wrap">
            <CategoryReferenceField
              className="flex-1 min-w-[200px]"
              label="Categorías"
              ids={(condition as any).category_ids ?? []}
              onChangeIds={(ids) => updateField("category_ids", ids)}
            />
            <div className="space-y-1">
              <Label className="text-xs">Cantidad mín.</Label>
              <Input
                type="number"
                className="w-[100px]"
                value={(condition as any).value ?? 1}
                onChange={(e) => updateField("value", parseInt(e.target.value) || 1)}
              />
            </div>
            <div className="flex items-center gap-2 pt-5">
              <Switch
                checked={
                  (condition as any).include_descendants ??
                  DEFAULT_INCLUDE_DESCENDANTS
                }
                onCheckedChange={(val) => updateField("include_descendants", val)}
              />
              <Label className="text-xs">Incluir subcategorías</Label>
            </div>
          </div>
        );

      case "customer_level":
        return <CustomerLevelSelect condition={condition} updateField={updateField} />;

      case "payment_method":
        return <PaymentMethodSelect condition={condition} updateField={updateField} />;

      case "new_customer":
        return (
          <p className="text-sm text-muted-foreground pt-2">
            Se aplica cuando el cliente no tiene pedidos anteriores
          </p>
        );

      case "customer_birthday":
        return (
          <div className="flex gap-2 items-end">
            <div className="space-y-1">
              <Label className="text-xs">Días antes</Label>
              <Input
                type="number"
                className="w-[100px]"
                value={(condition as any).days_before ?? 0}
                onChange={(e) => updateField("days_before", parseInt(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Días después</Label>
              <Input
                type="number"
                className="w-[100px]"
                value={(condition as any).days_after ?? 7}
                onChange={(e) => updateField("days_after", parseInt(e.target.value) || 0)}
              />
            </div>
          </div>
        );

      case "date_range":
        return (
          <div className="flex gap-2 items-end">
            <div className="space-y-1">
              <Label className="text-xs">Desde</Label>
              <Input
                type="datetime-local"
                value={(condition as any).from ?? ""}
                onChange={(e) => updateField("from", e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Hasta</Label>
              <Input
                type="datetime-local"
                value={(condition as any).to ?? ""}
                onChange={(e) => updateField("to", e.target.value)}
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex gap-3 items-start p-3 border rounded-lg bg-muted/30">
      <div className="flex-1 space-y-3">
        <div className="space-y-1">
          <Label className="text-xs">Condición</Label>
          <Select
            value={condition.type}
            onValueChange={(val) => handleTypeChange(val as ConditionType)}
          >
            <SelectTrigger className="w-full max-w-[280px]">
              <SelectValue placeholder="Seleccionar condición" />
            </SelectTrigger>
            <SelectContent>
              {/* consignment_channel y franchisee_exclusion son marcadores que
                  se gestionan con las casillas de Opciones avanzadas, no
                  desde acá. */}
              {Object.entries(CONDITION_TYPE_LABELS)
                .filter(
                  ([key]) =>
                    key !== "consignment_channel" &&
                    key !== "franchisee_exclusion" &&
                    (key !== "brand_in_cart" ||
                      !hideBrands ||
                      condition.type === "brand_in_cart"),
                )
                .map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
        {renderFields()}
      </div>
      <Button variant="ghost" size="icon" onClick={onRemove} className="mt-6">
        <Trash2 className="w-4 h-4 text-destructive" />
      </Button>
    </div>
  );
};
