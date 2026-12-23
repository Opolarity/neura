import { RefundBase } from "../types/Returns.types";

export interface ReturnSettlement {
    /** Positivo = el cliente paga; negativo = se le devuelve; 0 = no se mueve dinero. */
    net: number;
    /** Pagado por el cliente. null si el backend no envía la base. */
    paid: number | null;
    /** Lo que el cliente sigue debiendo del pedido después de esta operación. */
    debt: number;
}

const round2 = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100;

/**
 * Misma regla que `fn_return_net_difference`: se devuelve lo pagado por encima de lo que
 * vale el pedido después de la devolución, sin pasar del valor de lo devuelto. Si el cambio
 * es por algo más caro, se cobra solo la diferencia.
 */
export const settleReturn = ({
    returned,
    exchanged,
    shipping,
    base,
}: {
    returned: number;
    exchanged: number;
    /** Envío que se devuelve; 0 si no se devuelve. */
    shipping: number;
    base: RefundBase | null;
}): ReturnSettlement => {
    const difference = round2(exchanged - returned - shipping);
    if (!base) return { net: difference, paid: null, debt: 0 };

    const finalValue = base.value + difference;
    const net = difference >= 0
        ? difference
        : -Math.min(-difference, Math.max(0, round2(base.paid - finalValue)));

    return {
        net: net || 0,
        paid: base.paid,
        debt: Math.max(0, round2(finalValue - base.paid - net)),
    };
};
