import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/shared/utils/utils";
import { PermissionModule, PermissionScreen } from "../../types/Permissions.types";

interface PermissionModuleSelectorProps {
  modules: PermissionModule[];
  selectedIds: number[];
  onToggle: (id: number) => void;
  disabled?: boolean;
  emptyMessage: string;
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
}

// Sin tildes ni mayúsculas: "produccion" encuentra "Producción".
const normalize = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// El `code` no se muestra, pero sí se busca a propósito: los nombres están en
// español y los codes en inglés.
const filterModules = (modules: PermissionModule[], term: string) =>
  modules.flatMap((module) => {
    if (normalize(module.name).includes(term)) return [module];

    const screens = module.screens.filter((screen) =>
      [
        screen.name,
        screen.description,
        ...screen.actions.flatMap((action) => [action.label, action.code]),
      ].some((text) => normalize(text).includes(term))
    );
    return screens.length > 0 ? [{ ...module, screens }] : [];
  });

const PermissionModuleSelector = ({
  modules,
  selectedIds,
  onToggle,
  disabled = false,
  emptyMessage,
  search,
  onSearchChange,
  searchPlaceholder = "Buscar permiso...",
}: PermissionModuleSelectorProps) => {
  const [activeName, setActiveName] = useState<string | null>(null);

  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);
  const term = normalize(search.trim());
  const results = useMemo(
    () => (term ? filterModules(modules, term) : []),
    [modules, term]
  );

  if (modules.length === 0) {
    return <p className="text-sm text-muted-foreground py-2">{emptyMessage}</p>;
  }

  const active =
    modules.find((module) => module.name === activeName) ?? modules[0];

  const renderScreen = (screen: PermissionScreen) => (
    <div
      key={`${screen.name}-${screen.actions[0].id}`}
      role="group"
      aria-label={screen.name}
      className="border-t py-3 first:border-t-0"
    >
      <p className="text-sm font-medium">{screen.name}</p>
      {screen.description && (
        <p className="text-xs text-muted-foreground">{screen.description}</p>
      )}
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
        {screen.actions.map((action) => (
          <div key={action.id} className="flex items-center gap-2">
            <Checkbox
              id={`permission-${action.id}`}
              checked={selected.has(action.id)}
              onCheckedChange={() => onToggle(action.id)}
              disabled={disabled}
            />
            <Label
              htmlFor={`permission-${action.id}`}
              className="cursor-pointer text-sm font-normal"
            >
              {action.label}
            </Label>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          className="pl-8"
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      {/* `relative` es necesario en los contenedores con scroll: el Checkbox de
          Radix renderiza un input oculto con position:absolute que, sin un
          bloque contenedor aquí, escapa al recorte y estira el documento. */}
      {term ? (
        <div className="relative max-h-[32rem] overflow-y-auto rounded-md border px-4">
          {results.length > 0 ? (
            results.map((module) => (
              <section key={module.name} className="border-t py-3 first:border-t-0">
                <h3 className="text-xs font-medium text-muted-foreground">
                  {module.name}
                </h3>
                {module.screens.map(renderScreen)}
              </section>
            ))
          ) : (
            <p className="text-sm text-muted-foreground py-4">
              Ningún permiso coincide con "{search}".
            </p>
          )}
        </div>
      ) : (
        <div className="grid overflow-hidden rounded-md border md:h-[37rem] md:grid-cols-[13rem_minmax(0,1fr)]">
          <nav
            aria-label="Módulos"
            className="flex gap-1 overflow-x-auto border-b p-2 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r"
          >
            {modules.map((module) => {
              const actions = module.screens.flatMap((screen) => screen.actions);
              const marked = actions.filter((action) => selected.has(action.id)).length;
              const isActive = module.name === active.name;
              return (
                <button
                  key={module.name}
                  type="button"
                  aria-current={isActive}
                  onClick={() => setActiveName(module.name)}
                  className={cn(
                    "flex shrink-0 items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    isActive ? "bg-muted font-medium" : "hover:bg-muted"
                  )}
                >
                  <span className="whitespace-nowrap">{module.name}</span>
                  <span
                    className={cn(
                      "whitespace-nowrap text-xs font-normal",
                      marked === 0 ? "text-muted-foreground" : "text-foreground"
                    )}
                  >
                    {marked}/{actions.length}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* La key reinicia el scroll al cambiar de módulo. */}
          <div
            key={active.name}
            className="relative max-h-[32rem] overflow-y-auto p-4 md:max-h-none"
          >
            <h3 className="font-medium">{active.name}</h3>
            <div className="mt-1">{active.screens.map(renderScreen)}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PermissionModuleSelector;
