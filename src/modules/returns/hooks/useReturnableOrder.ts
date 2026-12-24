import { useCallback, useEffect, useRef, useState } from "react";
import { returnsService } from "../services/Returns.service";
import type { ReturnableOrder } from "../types/Returns.types";

/** Qué se puede cambiar o devolver de un pedido. Con `null` no pide nada. */
export const useReturnableOrder = (orderId: number | null) => {
  const [order, setOrder] = useState<ReturnableOrder | null>(null);
  const [loading, setLoading] = useState(orderId !== null);
  const request = useRef(0);

  const reload = useCallback(async () => {
    const current = ++request.current;
    setOrder(null);
    if (orderId === null) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { header } = await returnsService.getDocumentProducts({ order_id: orderId });
      if (current !== request.current) return;
      if (header?.return_summary) {
        setOrder({
          ...header.return_summary,
          id: header.order_id,
          date: null,
          customer_name: header.customer_name,
          document_number: header.customer_document_number,
          total: header.total,
          status_code: header.order_situation?.status_code ?? null,
          situation_name: header.order_situation_name,
        });
      }
    } catch (error) {
      // El menú lo dice y al abrirlo otra vez se reintenta.
      console.error("Error loading returnable order:", error);
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    reload();
    return () => {
      request.current++;
    };
  }, [reload]);

  return { order, loading, reload };
};
