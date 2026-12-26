import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Store, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { MultiSelect } from "@/shared/components/MultiSelect";
import { DateRangeFilter } from "@/shared/components/date-range";
import { PriceRulePerformanceView } from "@/modules/reports/components/price-rules/PriceRulePerformance";
import FranchiseeEntryModal from "../components/franchise-stock/FranchiseeEntryModal";
import FranchiseeSelect from "../components/franchise-stock/FranchiseeSelect";
import { useFranchisePriceRules } from "../hooks/useFranchisePriceRules";

// Mismo tope que los reportes del ERP; franquiciados lo vuelve a validar.
const MAX_RANGE_DAYS = 90;

/**
 * Reglas de precios de franquicias (/sales/products/franchise/price-rules), S-387.
 *
 * El "Desempeño por regla" de cada franquiciado, igual al que la sucursal ve en
 * su ERP (Reportes > Reglas de precios), para revisar y mejorar las reglas que
 * Overtake crea en cada sucursal sin entrar con un usuario por sucursal. Solo
 * lectura: los datos los da franquiciados por la edge function puente.
 */
const FranchisePriceRules = () => {
  const navigate = useNavigate();
  const {
    franchisees,
    loadingFranchisees,
    tenantReference,
    onSelectFranchisee,
    range,
    setRange,
    data,
    loading,
    reloading,
    ruleOptions,
    selectedRuleIds,
    setSelectedRuleIds,
    hasSelection,
  } = useFranchisePriceRules();

  const franchisee = franchisees.find((f) => f.code === tenantReference);

  // Igual que Stock y Conciliación: se entra eligiendo franquiciado.
  const [showEntryModal, setShowEntryModal] = useState(true);

  return (
    <div className="h-full min-h-0 flex flex-col gap-4 overflow-y-auto">
      <FranchiseeEntryModal
        open={showEntryModal}
        franchisees={franchisees}
        loading={loadingFranchisees}
        description="Elige de qué franquiciado quieres ver el desempeño de sus reglas de precios."
        onAccept={(tenant) => {
          onSelectFranchisee(tenant);
          setShowEntryModal(false);
        }}
      />

      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/sales/products/franchise")}
          aria-label="Volver a Ventas de franquiciados"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Reglas de precios de franquicias
          </h1>
          <p className="text-sm text-muted-foreground">
            Cómo rinde cada regla de precios en la sucursal que elijas: es el
            mismo reporte que la sucursal ve en su ERP.
          </p>
        </div>
      </div>

      {/* Todos los filtros en una fila; en pantallas angostas, uno debajo de otro.
          Los atajos y "Quitar" van debajo de su campo para no desalinearla. */}
      <div className="rounded-lg border bg-card p-4 grid items-start gap-4 xl:grid-cols-[240px_400px_minmax(0,1fr)] [&_label]:text-xs [&_label]:text-muted-foreground">
        <div className="grid gap-2">
          <Label>Franquiciado</Label>
          <FranchiseeSelect
            franchisees={franchisees}
            value={tenantReference ?? ""}
            onValueChange={onSelectFranchisee}
            disabled={loadingFranchisees}
            placeholder={
              loadingFranchisees
                ? "Cargando franquiciados..."
                : "Selecciona un franquiciado"
            }
          />
        </div>
        <DateRangeFilter
          startDate={range.startDate}
          endDate={range.endDate}
          onChange={setRange}
          startLabel="Desde"
          endLabel="Hasta"
          presetsPosition="bottom"
          maxRangeDays={MAX_RANGE_DAYS}
        />
        <div className="space-y-3">
          <div className="grid gap-2">
            <Label>Reglas</Label>
            <MultiSelect
              options={ruleOptions}
              value={selectedRuleIds}
              onChange={setSelectedRuleIds}
              placeholder="Todas las reglas"
              showSearch
              disabled={ruleOptions.length === 0}
            />
          </div>
          {hasSelection && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedRuleIds([])}
              className="h-7 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
              Quitar filtro de reglas
            </Button>
          )}
        </div>
      </div>

      {tenantReference ? (
        <PriceRulePerformanceView
          data={data}
          loading={loading}
          reloading={reloading}
          scopeName={franchisee?.name?.trim() || tenantReference}
          setSelectedRuleIds={setSelectedRuleIds}
          hasSelection={hasSelection}
          startDate={range.startDate}
          endDate={range.endDate}
        />
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Store className="w-6 h-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Elige un franquiciado para ver el desempeño de sus reglas de precios.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default FranchisePriceRules;
