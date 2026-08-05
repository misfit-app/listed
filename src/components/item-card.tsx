import { useState } from "react";
import { ExternalLink, GripVertical, MoreVertical, Trash2 } from "lucide-react";
import { formatMoney } from "@/lib/totals";
import { useI18n } from "@/lib/i18n";

export type ItemCardData = {
  id: string;
  url: string;
  title: string | null;
  image_url: string | null;
  store_domain: string | null;
  price: number | null;
  currency: string | null;
};

type Props = {
  item: ItemCardData;
  onRemove?: (id: string) => void;
  draggable?: boolean;
  dragging?: boolean;
  onDragStart?: () => void;
  onDragEnter?: () => void;
  onDragEnd?: () => void;
  plannedLabel?: string | null;
  otherLists?: { id: string; name: string }[];
  onMove?: (itemId: string, destinationListId: string) => void;
};

export function ItemCard({
  item,
  onRemove,
  draggable = false,
  dragging = false,
  onDragStart,
  onDragEnter,
  onDragEnd,
  plannedLabel,
  otherLists,
  onMove,
}: Props) {
  const { t, intlLocale } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);


  return (
    <article
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnter={onDragEnter}
      onDragEnd={onDragEnd}
      onDragOver={(event) => event.preventDefault()}
      className={`group relative flex gap-4 border-b border-border bg-card/40 p-3 transition-opacity sm:gap-6 sm:p-4 ${
        dragging ? "opacity-40" : "opacity-100"
      }`}
    >
      <div className="h-28 w-24 shrink-0 overflow-hidden bg-muted sm:h-40 sm:w-32">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title ?? t("item.imageAlt")}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center label-caps text-muted-foreground">
            {t("item.noImage")}
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
        <div className="min-w-0">
          <p className="label-caps text-muted-foreground">
            {item.store_domain ?? t("item.link")}
          </p>
          <h3 className="mt-1 line-clamp-2 text-lg leading-snug sm:text-xl">
            {item.title ?? item.url}
          </h3>
          {plannedLabel ? (
            <p className="mt-1 label-caps text-muted-foreground">↳ {plannedLabel}</p>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="text-base tabular-nums">
            {item.price != null
              ? formatMoney(
                  Number(item.price),
                  (item.currency || "EUR").toUpperCase(),
                  intlLocale,
                )
              : t("item.noPrice")}
          </span>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="label-caps inline-flex items-center gap-1 text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
          >
            {t("item.viewAtStore")} <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      <div className="flex flex-col items-end justify-between">
        {onRemove ? (
          <button
      <div className="relative flex flex-col items-end justify-between">
        <div className="flex items-center gap-1">
          {onMove ? (
            <div className="relative">
              <button
                aria-label={t("item.moveTo")}
                onClick={() => setMenuOpen((open) => !open)}
                className="p-1 text-muted-foreground transition-colors hover:text-foreground"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              {menuOpen ? (
                <div className="absolute right-0 top-8 z-30 w-56 border border-border bg-card p-3 shadow-sm">
                  <p className="label-caps text-muted-foreground">{t("item.moveTo")}</p>
                  {otherLists && otherLists.length > 0 ? (
                    <ul className="mt-2">
                      {otherLists.map((list) => (
                        <li key={list.id}>
                          <button
                            onClick={() => {
                              setMenuOpen(false);
                              onMove(item.id, list.id);
                            }}
                            className="w-full truncate py-2 text-left text-sm transition-colors hover:text-foreground"
                          >
                            {list.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {t("item.noOtherLists")}
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}
          {onRemove ? (
            <button
              aria-label={t("item.remove")}
              onClick={() => onRemove(item.id)}
              className="p-1 text-muted-foreground transition-colors hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null}
        </div>

            className="cursor-grab p-1 text-muted-foreground opacity-40 transition-opacity group-hover:opacity-100"
          >
            <GripVertical className="h-4 w-4" />
          </span>
        ) : null}
      </div>
    </article>
  );
}
