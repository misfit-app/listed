import { computeTotals, formatTotals } from "@/lib/totals";
import { useI18n } from "@/lib/i18n";

export function TotalsBar({
  items,
  count,
}: {
  items: { price: number | null; currency: string | null }[];
  count: number;
}) {
  const { t, intlLocale } = useI18n();
  const totals = computeTotals(items);

  return (
    <div className="sticky bottom-0 z-20 border-t border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-baseline justify-between gap-2 px-5 py-4">
        <span className="label-caps text-muted-foreground">
          {t(count === 1 ? "common.item" : "common.items", { count })} ·{" "}
          {t("detail.totalLabel")}
        </span>
        <span className="font-display text-2xl tabular-nums sm:text-3xl">
          {formatTotals(totals, intlLocale)}
        </span>
      </div>
    </div>
  );
}
