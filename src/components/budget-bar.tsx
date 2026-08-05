import { useState } from "react";
import { X } from "lucide-react";
import { computeTotals, formatMoney } from "@/lib/totals";
import { useI18n } from "@/lib/i18n";

type Props = {
  budget: number | null;
  currency: string | null;
  items: { price: number | null; currency: string | null }[];
  onSave?: (budget: number, currency: string) => void;
  onDisable?: () => void;
};

export function BudgetBar({ budget, currency, items, onSave, onDisable }: Props) {
  const { t, intlLocale } = useI18n();
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(budget != null ? String(budget) : "");
  const [code, setCode] = useState((currency || "EUR").toUpperCase());

  const budgetCurrency = (currency || "EUR").toUpperCase();
  const totals = computeTotals(items);
  const spent = totals.find((entry) => entry.currency === budgetCurrency)?.amount ?? 0;
  const hasOtherCurrencies = totals.some((entry) => entry.currency !== budgetCurrency);
  const target = budget ?? 0;
  const ratio = target > 0 ? spent / target : 0;
  const over = ratio > 1;

  return (
    <section className="mt-8 border border-border bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="label-caps text-muted-foreground">{t("budget.label")}</p>
        <div className="flex items-center gap-3">
          <span className="font-display text-2xl tabular-nums">
            {formatMoney(spent, budgetCurrency, intlLocale)} /{" "}
            {budget != null ? formatMoney(budget, budgetCurrency, intlLocale) : "—"}
          </span>
          {onSave ? (
            <button
              onClick={() => setEditing((value) => !value)}
              className="label-caps text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
            >
              {t("budget.edit")}
            </button>
          ) : null}
          {onDisable ? (
            <button
              onClick={onDisable}
              aria-label={t("budget.turnOff")}
              className="p-1 text-muted-foreground transition-colors hover:text-destructive"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-4 h-2 w-full bg-muted">
        <div
          className={`h-full transition-all ${over ? "bg-destructive" : "bg-primary"}`}
          style={{ width: `${Math.min(100, Math.max(0, ratio * 100))}%` }}
        />
      </div>

      {over ? (
        <p className="mt-3 label-caps text-destructive">{t("budget.overBudget")}</p>
      ) : null}
      {hasOtherCurrencies ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {t("budget.mixedCurrencyNote", { currency: budgetCurrency })}
        </p>
      ) : null}

      {editing && onSave ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const parsed = Number.parseFloat(amount.replace(",", "."));
            if (!Number.isFinite(parsed)) return;
            onSave(parsed, (code || "EUR").toUpperCase().slice(0, 3));
            setEditing(false);
          }}
          className="mt-5 flex flex-wrap items-end gap-4"
        >
          <div>
            <label className="label-caps text-muted-foreground">{t("budget.amountLabel")}</label>
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              inputMode="decimal"
              className="mt-2 w-32 border-b border-input bg-transparent py-2 outline-none focus:border-ring"
            />
          </div>
          <div>
            <label className="label-caps text-muted-foreground">{t("budget.currencyLabel")}</label>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              maxLength={3}
              className="mt-2 w-20 border-b border-input bg-transparent py-2 uppercase outline-none focus:border-ring"
            />
          </div>
          <button
            type="submit"
            className="label-caps bg-primary px-5 py-3 text-primary-foreground transition-opacity hover:opacity-85"
          >
            {t("budget.save")}
          </button>
        </form>
      ) : null}
    </section>
  );
}
