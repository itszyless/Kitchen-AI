import type { Unit } from "./types";

/** "300 g", "1.5 l" or "6 pcs". Larger weights and volumes use the larger unit. */
export function amountText(quantity: number, unit: Unit) {
  const round = (n: number, digits = 1) => Number(n.toFixed(digits));
  if (unit === "piece")
    return round(quantity) === 1 ? "1 pc" : `${round(quantity)} pcs`;
  if (quantity >= 1000)
    return `${round(quantity / 1000, 2)} ${unit === "g" ? "kg" : "l"}`;
  return `${round(quantity)} ${unit}`;
}
/** A sensible step for plus and minus buttons. */
export const amountStep = (quantity: number, unit: Unit) =>
  unit === "piece" ? 1 : quantity > 1000 ? 100 : quantity > 250 ? 50 : 25;
