import { useMemo } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useShippingLocations } from "../hooks/useShippingLocations";
import type { FranchiseeLocation } from "../types/franchisee.types";

interface FranchiseeLocationFieldsProps {
  value: FranchiseeLocation;
  onChange: (location: FranchiseeLocation) => void;
  disabled: boolean;
}

interface LevelSelectProps {
  id: string;
  label: string;
  value: number | null;
  options: { id: number; name: string }[];
  onChange: (id: number | null) => void;
  disabled: boolean;
}

const NONE = "none";

const LevelSelect = ({ id, label, value, options, onChange, disabled }: LevelSelectProps) => (
  <div className="min-w-0 space-y-2">
    <Label htmlFor={id}>{label}</Label>
    <Select
      value={value === null ? "" : String(value)}
      // Dentro de un <form>, el Select de Radix avisa "" al montar sus opciones.
      onValueChange={(next) => next && onChange(next === NONE ? null : Number(next))}
      disabled={disabled}
    >
      <SelectTrigger id={id}>
        <SelectValue placeholder="Seleccionar" />
      </SelectTrigger>
      <SelectContent>
        {value !== null && <SelectItem value={NONE}>Sin especificar</SelectItem>}
        {options.map((option) => (
          <SelectItem key={option.id} value={String(option.id)}>
            {option.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

/** Ubicación opcional. Al cambiar un nivel se limpian los de abajo. */
export const FranchiseeLocationFields = ({
  value,
  onChange,
  disabled,
}: FranchiseeLocationFieldsProps) => {
  const { countries, states, cities, neighborhoods, isLoading } = useShippingLocations();
  const { countryId, stateId, cityId, neighborhoodId } = value;

  const stateOptions = useMemo(
    () => states.filter((state) => state.country_id === countryId),
    [states, countryId],
  );
  const cityOptions = useMemo(
    () => cities.filter((city) => city.state_id === stateId),
    [cities, stateId],
  );
  const neighborhoodOptions = useMemo(
    () => neighborhoods.filter((neighborhood) => neighborhood.city_id === cityId),
    [neighborhoods, cityId],
  );

  const locked = disabled || isLoading;

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm text-muted-foreground">Ubicación (opcional)</legend>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <LevelSelect
          id="franchisee-country"
          label="País"
          value={countryId}
          options={countries}
          onChange={(id) =>
            onChange({ countryId: id, stateId: null, cityId: null, neighborhoodId: null })
          }
          disabled={locked}
        />
        <LevelSelect
          id="franchisee-state"
          label="Departamento"
          value={stateId}
          options={stateOptions}
          onChange={(id) => onChange({ ...value, stateId: id, cityId: null, neighborhoodId: null })}
          disabled={locked || countryId === null}
        />
        <LevelSelect
          id="franchisee-city"
          label="Provincia"
          value={cityId}
          options={cityOptions}
          onChange={(id) => onChange({ ...value, cityId: id, neighborhoodId: null })}
          disabled={locked || stateId === null}
        />
        <LevelSelect
          id="franchisee-neighborhood"
          label="Distrito"
          value={neighborhoodId}
          options={neighborhoodOptions}
          onChange={(id) => onChange({ ...value, neighborhoodId: id })}
          disabled={locked || cityId === null}
        />
      </div>
    </fieldset>
  );
};
