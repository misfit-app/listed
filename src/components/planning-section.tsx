import { useRef, useState } from "react";
import { GripVertical, Square, SquareCheck, Trash2, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export type ChecklistEntry = {
  id: string;
  description: string;
  linked_item_id: string | null;
};

type ItemOption = { id: string; title: string | null; url: string };

type Props = {
  entries: ChecklistEntry[];
  items: ItemOption[];
  readOnly?: boolean;
  onAdd?: (description: string) => void;
  onDelete?: (id: string) => void;
  onLink?: (id: string, itemId: string | null) => void;
  onDisable?: () => void;
  onReorder?: (ordered: ChecklistEntry[]) => void;
};

export function PlanningSection({
  entries,
  items,
  readOnly = false,
  onAdd,
  onDelete,
  onLink,
  onDisable,
  onReorder,
}: Props) {
  const { t } = useI18n();
  const [draft, setDraft] = useState("");
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const dragFrom = useRef<number | null>(null);
  const [order, setOrder] = useState<ChecklistEntry[] | null>(null);

  const rows = order ?? entries;
  const linkedIds = new Set(rows.map((row) => row.linked_item_id).filter(Boolean));

  function itemLabel(itemId: string) {
    const item = items.find((candidate) => candidate.id === itemId);
    return item?.title ?? item?.url ?? "";
  }

  return (
    <section className="mt-8 border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="label-caps text-muted-foreground">{t("planning.title")}</p>
        {!readOnly && onDisable ? (
          <button
            onClick={onDisable}
            aria-label={t("planning.turnOff")}
            className="p-1 text-muted-foreground transition-colors hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{t("planning.empty")}</p>
      ) : (
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {rows.map((entry, index) => {
            const linked = entry.linked_item_id != null;
            return (
              <li
                key={entry.id}
                draggable={!readOnly}
                onDragStart={() => {
                  dragFrom.current = index;
                  setOrder(rows);
                }}
                onDragEnter={() => {
                  const from = dragFrom.current;
                  if (from == null || from === index) return;
                  const next = [...rows];
                  const [moved] = next.splice(from, 1);
                  if (!moved) return;
                  next.splice(index, 0, moved);
                  dragFrom.current = index;
                  setOrder(next);
                }}
                onDragOver={(event) => event.preventDefault()}
                onDragEnd={() => {
                  dragFrom.current = null;
                  if (order) onReorder?.(order);
                  setOrder(null);
                }}
                className="flex flex-wrap items-center gap-3 py-3"
              >
                <button
                  type="button"
                  disabled={readOnly || !linked}
                  onClick={() => {
                    if (linked && confirm(t("planning.unlinkConfirm"))) onLink?.(entry.id, null);
                  }}
                  aria-label={linked ? t("planning.unlink") : t("planning.notLinked")}
                  className="text-muted-foreground disabled:opacity-100"
                >
                  {linked ? (
                    <SquareCheck className="h-5 w-5 text-foreground" />
                  ) : (
                    <Square className="h-5 w-5" />
                  )}
                </button>

                <span
                  className={`min-w-0 flex-1 text-base ${
                    linked ? "text-muted-foreground line-through" : ""
                  }`}
                >
                  {entry.description}
                  {linked ? (
                    <span className="ml-2 label-caps text-muted-foreground">
                      ↳ {itemLabel(entry.linked_item_id!)}
                    </span>
                  ) : null}
                </span>

                {!readOnly ? (
                  <div className="flex items-center gap-3">
                    {!linked ? (
                      pickerFor === entry.id ? (
                        <select
                          autoFocus
                          defaultValue=""
                          onChange={(event) => {
                            if (event.target.value) onLink?.(entry.id, event.target.value);
                            setPickerFor(null);
                          }}
                          onBlur={() => setPickerFor(null)}
                          className="border border-border bg-background px-2 py-1 text-sm"
                        >
                          <option value="">{t("planning.choosePlaceholder")}</option>
                          {items
                            .filter((item) => !linkedIds.has(item.id))
                            .map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.title ?? item.url}
                              </option>
                            ))}
                        </select>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPickerFor(entry.id)}
                          className="label-caps text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
                        >
                          {t("planning.link")}
                        </button>
                      )
                    ) : null}
                    <button
                      type="button"
                      onClick={() => onDelete?.(entry.id)}
                      aria-label={t("planning.deleteEntry")}
                      className="p-1 text-muted-foreground transition-colors hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <span aria-hidden className="cursor-grab p-1 text-muted-foreground opacity-40">
                      <GripVertical className="h-4 w-4" />
                    </span>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {!readOnly && onAdd ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const trimmed = draft.trim();
            if (!trimmed) return;
            onAdd(trimmed);
            setDraft("");
          }}
          className="mt-5 flex flex-wrap items-end gap-4"
        >
          <div className="min-w-48 flex-1">
            <label htmlFor="planned-item" className="label-caps text-muted-foreground">
              {t("planning.addLabel")}
            </label>
            <input
              id="planned-item"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={t("planning.addPlaceholder")}
              className="mt-2 w-full border-b border-input bg-transparent py-2 outline-none focus:border-ring"
            />
          </div>
          <button
            type="submit"
            className="label-caps bg-primary px-5 py-3 text-primary-foreground transition-opacity hover:opacity-85"
          >
            {t("planning.add")}
          </button>
        </form>
      ) : null}
    </section>
  );
}
