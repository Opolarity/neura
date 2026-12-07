import { cn } from "@/shared/utils/utils";
import type { DiscountUnit } from "../utils/percentDiscount";

interface DiscountUnitToggleProps {
  value: DiscountUnit;
  onChange: (value: DiscountUnit) => void;
  disabled?: boolean;
  className?: string;
}

const OPTIONS: { value: DiscountUnit; label: string; title: string }[] = [
  { value: "amount", label: "S/", title: "Descuento en soles" },
  { value: "percent", label: "%", title: "Descuento en porcentaje" },
];

/** Elige si un descuento manual se escribe en soles o en porcentaje (S-379). */
export function DiscountUnitToggle({ value, onChange, disabled, className }: DiscountUnitToggleProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Tipo de descuento"
      className={cn("inline-flex h-6 shrink-0 overflow-hidden rounded-md border text-xs", className)}
    >
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          title={o.title}
          disabled={disabled}
          onClick={() => value !== o.value && onChange(o.value)}
          className={cn(
            "min-w-6 px-1.5 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
            value === o.value
              ? "bg-primary text-primary-foreground"
              : "bg-background text-muted-foreground hover:bg-muted",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
