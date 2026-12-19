type Amount = number | null | undefined;

const hasValue = (value: Amount): value is number => value !== null && value !== undefined;

export const formatAmount = (value: Amount) =>
  hasValue(value) ? `S/ ${Number(value).toFixed(2)}` : "—";

/** El unitario: el total entre la cantidad. */
export const formatUnitAmount = (price: Amount, quantity: Amount) =>
  hasValue(price) && hasValue(quantity) && Number(quantity) !== 0
    ? formatAmount(Number(price) / Number(quantity))
    : "—";
