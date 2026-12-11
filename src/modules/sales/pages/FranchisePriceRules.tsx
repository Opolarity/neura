import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

      <div className="rounded-lg border bg-card p-4 flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <span className="text-sm font-medium text-foreground">Franquiciado</span>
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
            triggerClassName="w-[260px]"
          />
        </div>
        <DateRangeFilter
          startDate={range.startDate}
          endDate={range.endDate}
          onChange={setRange}
          startLabel="Desde"
          endLabel="Hasta"
          layout="inline"
          maxRangeDays={MAX_RANGE_DAYS}
        />
      </div>

      {tenantReference ? (
        <PriceRulePerformanceView
          data={data}
          loading={loading}
          reloading={reloading}
          ruleOptions={ruleOptions}
          selectedRuleIds={selectedRuleIds}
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
