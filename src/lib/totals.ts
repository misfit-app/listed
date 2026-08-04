export type Totals = { currency: string; amount: number }[];

export function computeTotals(
  items: { price: number | null; currency: string | null }[],
): Totals {
  const map = new Map<string, number>();
  for (const item of items) {
    if (item.price == null) continue;
    const currency = (item.currency || "EUR").toUpperCase();
    map.set(currency, (map.get(currency) ?? 0) + Number(item.price));
  }
  return [...map.entries()]
    .map(([currency, amount]) => ({ currency, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      currencyDisplay: "code",
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function formatTotals(totals: Totals) {
  if (totals.length === 0) return "—";
  return totals.map((t) => formatMoney(t.amount, t.currency)).join("  +  ");
}
