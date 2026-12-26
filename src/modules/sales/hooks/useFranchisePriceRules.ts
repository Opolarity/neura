import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { toastError } from "@/shared/utils/toastError";
import { isQueryReloading } from "@/modules/reports/utils/queryLoading";
import { getFirstDayOfMonth, getTodayDate } from "@/shared/utils/date";
import type { DateRangeValue } from "@/shared/components/date-range";
import { fetchFranchiseTenants } from "../services/FranchiseStock.service";
import { fetchFranchisePriceRulePerformance } from "../services/FranchisePriceRules.service";
import type { FranchiseeTenant } from "../types/FranchiseStock.types";

// Mismo rango por defecto que el reporte de la sucursal: el mes en curso. Así las
// dos pantallas abren con las mismas cifras.
const defaultRange = (): DateRangeValue => ({
  startDate: getFirstDayOfMonth(),
  endDate: getTodayDate(),
});

/**
 * S-387: estado de "Reglas de precios de franquicias". Un franquiciado a la
 * vez: las reglas son de cada sucursal (sus ids y nombres no se comparten), así
 * que no se suman entre sucursales.
 */
export const useFranchisePriceRules = () => {
  const [franchisees, setFranchisees] = useState<FranchiseeTenant[]>([]);
  const [loadingFranchisees, setLoadingFranchisees] = useState(true);
  const [tenantReference, setTenantReference] = useState<string | null>(null);
  const [range, setRange] = useState<DateRangeValue>(defaultRange);
  const [selectedRules, setSelectedRules] = useState<{ value: string; label: string }[]>([]);
  const selectedRuleIds = useMemo(() => selectedRules.map((r) => r.value), [selectedRules]);

  useEffect(() => {
    let cancelled = false;
    fetchFranchiseTenants()
      .then((tenants) => {
        if (!cancelled) setFranchisees(tenants);
      })
      .catch((error) => {
        console.error("Error cargando franquiciados:", error);
        if (!cancelled) toastError(error, "No se pudo cargar la lista de franquiciados");
      })
      .finally(() => {
        if (!cancelled) setLoadingFranchisees(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const ruleIds = useMemo(
    () => selectedRuleIds.map(Number).filter((n) => Number.isInteger(n) && n > 0),
    [selectedRuleIds],
  );

  const report = useQuery({
    queryKey: ["franchise_price_rule_performance", tenantReference, range, ruleIds],
    queryFn: () =>
      fetchFranchisePriceRulePerformance(tenantReference as string, {
        startDate: range.startDate,
        endDate: range.endDate,
        ruleIds,
      }),
    enabled: !!tenantReference,
    staleTime: 1000 * 60 * 5,
    // Al cambiar reglas o fechas se sigue viendo lo anterior mientras carga;
    // al cambiar de franquiciado no, para no mostrar datos de otra sucursal.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === tenantReference ? keepPreviousData(previous) : undefined,
    retry: false,
  });

  useEffect(() => {
    if (report.error) toastError(report.error, "No se pudo cargar el reporte del franquiciado");
  }, [report.error]);

  // El reporte solo ofrece reglas con ventas en el rango: las elegidas se conservan
  // con su nombre para que el filtro se siga viendo al cambiar las fechas.
  const ruleOptions = useMemo(() => {
    const options = (report.data?.rule_options ?? []).map((r) => ({ value: String(r.id), label: r.name }));
    const missing = selectedRules.filter((s) => !options.some((o) => o.value === s.value));
    return [...options, ...missing];
  }, [report.data, selectedRules]);

  const setSelectedRuleIds = (ids: string[]) =>
    setSelectedRules(ruleOptions.filter((o) => ids.includes(o.value)));

  // Las reglas son de cada franquiciado: al cambiarlo, la selección no aplica.
  const onSelectFranchisee = (code: string) => {
    setSelectedRules([]);
    setTenantReference(code || null);
  };

  return {
    franchisees,
    loadingFranchisees,
    tenantReference,
    onSelectFranchisee,
    range,
    setRange,
    data: report.data,
    loading: report.isLoading,
    reloading: isQueryReloading(report),
    ruleOptions,
    selectedRuleIds,
    setSelectedRuleIds,
    hasSelection: ruleIds.length > 0,
  };
};
