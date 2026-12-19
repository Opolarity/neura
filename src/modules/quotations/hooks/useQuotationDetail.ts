import { useCallback, useEffect, useState } from "react";
import { fetchQuotationById } from "../services/Quotations.service";
import { QuotationDetailApi, ServiceTab } from "../types/Quotations.types";
import { QuotationLines, useQuotationLines } from "./useQuotationLines";

/** El orden en que se ven las tablas del detalle. */
const KINDS: ServiceTab[] = ["SERVICE", "MATERIAL"];

/**
 * Una cotización con sus líneas. Un proveedor puede vender material y además
 * hacer el trabajo, así que la misma cotización lleva servicios, materiales o
 * los dos: se piden por separado y se enseña solo lo que tenga.
 */
export const useQuotationDetail = (id: number) => {
  const [quotation, setQuotation] = useState<QuotationDetailApi["quotation"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const servicios = useQuotationLines(id, "SERVICE");
  const materiales = useQuotationLines(id, "MATERIAL");

  const { reset: resetServicios, refetch: refetchServicios } = servicios;
  const { reset: resetMateriales, refetch: refetchMateriales } = materiales;

  const loadHeader = useCallback(async () => {
    const data = await fetchQuotationById(id);
    setQuotation(data.quotation);
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let vigente = true;
    setLoading(true);
    setError(null);
    // Las tres juntas: sin los dos tipos de línea no se sabe qué tablas van.
    Promise.all([loadHeader(), resetServicios(), resetMateriales()])
      .catch((err) => {
        console.error("Error fetching quotation detail:", err);
        if (vigente) setError("No se pudo cargar la cotización");
      })
      .finally(() => {
        if (vigente) setLoading(false);
      });
    return () => {
      vigente = false;
    };
  }, [id, loadHeader, resetServicios, resetMateriales]);

  const refetch = useCallback(async () => {
    await Promise.all([
      loadHeader().catch((err) => console.error("Error fetching quotation detail:", err)),
      refetchServicios(),
      refetchMateriales(),
    ]);
  }, [loadHeader, refetchServicios, refetchMateriales]);

  const lines: Record<ServiceTab, QuotationLines> = {
    SERVICE: servicios,
    MATERIAL: materiales,
  };

  return {
    quotation,
    lines,
    /** Los tipos que la cotización tiene de verdad, en orden. */
    kinds: KINDS.filter((kind) => lines[kind].lineCount > 0),
    // El backend los calcula sobre TODA la cotización, pidas el tipo que pidas.
    paymentTotals: servicios.totals ?? materiales.totals,
    loading,
    error,
    refetch,
  };
};
