import { ExchangeProduct, ReturnProduct } from "../types/Returns.types";

/**
 * Unidades que puede llevarse una línea de cambio: el stock virtual de la prenda
 * más las que el cliente devuelve de esa misma prenda en el cambio, menos lo que
 * ya piden otras líneas iguales. `null` si no se conoce el stock (líneas ya
 * guardadas). Es una ayuda en pantalla: quien decide es el backend.
 */
export const getExchangeAvailable = (
    index: number,
    exchangeProducts: ExchangeProduct[],
    returnProducts: ReturnProduct[],
): number | null => {
    const line = exchangeProducts[index];
    if (line?.stock === undefined || line.stock === null) return null;

    const returned = returnProducts
        .filter((p) => p.product_variation_id === line.variation_id)
        .reduce((sum, p) => sum + p.quantity, 0);
    const inOtherLines = exchangeProducts
        .filter((p, i) =>
            i !== index
            && p.variation_id === line.variation_id
            && p.stock_type_id === line.stock_type_id)
        .reduce((sum, p) => sum + p.quantity, 0);

    return Math.max(line.stock + returned - inOtherLines, 0);
};

/** Mensaje de la primera línea que pide más de lo disponible, o `null`. */
export const getExchangeStockError = (
    exchangeProducts: ExchangeProduct[],
    returnProducts: ReturnProduct[],
): string | null => {
    for (let i = 0; i < exchangeProducts.length; i++) {
        const available = getExchangeAvailable(i, exchangeProducts, returnProducts);
        const line = exchangeProducts[i];
        if (available !== null && line.quantity > available) {
            return `No hay stock para entregar ${line.quantity} de "${line.product_name}". Disponible: ${available}.`;
        }
    }
    return null;
};
