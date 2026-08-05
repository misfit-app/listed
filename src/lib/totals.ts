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

/**
 * Number formatting and symbol placement follow the display locale;
 * the currency code stays exactly as saved on the item.
 */
export function formatMoney(amount: number, currency: string, locale = "en-US") {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "symbol",
    }).format(amount);
  } catch {
    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        currencyDisplay: "code",
      }).format(amount);
    } catch {
      return `${currency} ${amount.toFixed(2)}`;
    }
  }
}

export function formatTotals(totals: Totals, locale = "en-US") {
  if (totals.length === 0) return "—";
  return totals.map((t) => formatMoney(t.amount, t.currency, locale)).join("  +  ");
}
