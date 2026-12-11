import { buildEndpoint } from "@/shared/utils/query";
import { invokeFunction } from "@/integrations/supabase/invokeFunction";
import type { PriceRulePerformance } from "@/modules/reports/services/reports.service";

export interface FranchisePriceRulesFilters {
  startDate: string | null;
  endDate: string | null;
  ruleIds: number[];
}

/**
 * S-387: "Desempeño por regla" de un franquiciado, el mismo reporte que la
 * sucursal ve en su ERP (T-1158). Va contra get-franchise-price-rule-performance,
 * el puente de este backend que firma la llamada a franquiciados.
 */
export const fetchFranchisePriceRulePerformance = async (
  tenantReference: string,
  filters: FranchisePriceRulesFilters,
): Promise<PriceRulePerformance> => {
  const endpoint = buildEndpoint("get-franchise-price-rule-performance", {
    tenant_reference: tenantReference,
    start_date: filters.startDate,
    end_date: filters.endDate,
    rule_ids: filters.ruleIds.length ? filters.ruleIds.join(",") : null,
  });

  return (await invokeFunction(endpoint, { method: "GET" })) as PriceRulePerformance;
};
