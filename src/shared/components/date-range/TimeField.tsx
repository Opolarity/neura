import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/shared/utils/utils";

export interface TimeFieldProps {
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  minuteStep?: number;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  className?: string;
  triggerClassName?: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
const isTime = (v: string | null): v is string => !!v && /^\d{1,2}:\d{2}$/.test(v);

const TimeField = ({ value, onChange, placeholder = "--:--", minuteStep = 5, disabled = false, id, "aria-label": ariaLabel, className, triggerClassName }: TimeFieldProps) => {
  const [open, setOpen] = useState(false);
  const hourRef = useRef<HTMLButtonElement>(null);
  const minuteRef = useRef<HTMLButtonElement>(null);

  const [hh, mm] = isTime(value)
    ? (() => { const [h, m] = value.split(":"); return [pad(Number(h)), pad(Number(m))]; })()
    : [null, null];

  const hours = Array.from({ length: 24 }, (_, i) => pad(i));
  const step = minuteStep > 0 && minuteStep <= 60 ? minuteStep : 5;
  const minuteSet = new Set<number>();
  for (let m = 0; m < 60; m += step) minuteSet.add(m);
  if (mm !== null) minuteSet.add(Number(mm));
  const minutes = [...minuteSet].sort((a, b) => a - b).map(pad);

  const emit = (h: string, m: string) => onChange(`${h}:${m}`);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      hourRef.current?.scrollIntoView({ block: "center" });
      minuteRef.current?.scrollIntoView({ block: "center" });
    }, 0);
    return () => window.clearTimeout(t);
  }, [open]);

  const Column = ({ label, options, selected, selectedRef, onPick }: { label: string; options: string[]; selected: string | null; selectedRef: React.RefObject<HTMLButtonElement>; onPick: (v: string) => void; }) => (
    <div className="flex w-24 flex-col">
      <div className="px-2 pb-1 text-center text-xs font-medium text-muted-foreground">{label}</div>
      <div className="h-56 overflow-y-auto">
        <div className="flex flex-col gap-0.5 p-1 pr-2">
          {options.map((opt) => {
            const active = opt === selected;
            return (
              <button key={opt} ref={active ? selectedRef : undefined} type="button" onClick={() => onPick(opt)}
                className={cn("rounded-sm px-3 py-2 text-center text-sm tabular-nums transition-colors",
                  active ? "bg-primary text-primary-foreground" : "hover:bg-accent hover:text-accent-foreground")}>
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" disabled={disabled} aria-label={ariaLabel}
          className={cn("w-full justify-start text-left font-normal tabular-nums", !isTime(value) && "text-muted-foreground", triggerClassName, className)}>
          <Clock className="mr-2 h-4 w-4 shrink-0" />
          {isTime(value) ? value : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex divide-x">
          <Column label="Hora" options={hours} selected={hh} selectedRef={hourRef} onPick={(h) => emit(h, mm ?? "00")} />
          <Column label="Min" options={minutes} selected={mm} selectedRef={minuteRef} onPick={(m) => emit(hh ?? "00", m)} />
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default TimeField;
