import { Link } from "@tanstack/react-router";
import { useT } from "@/lib/i18n";

export function SiteFooter({
  containerClassName = "mx-auto max-w-6xl px-5",
}: {
  containerClassName?: string;
}) {
  const t = useT();

  return (
    <footer className="border-t border-border">
      <div
        className={`${containerClassName} flex flex-wrap items-center justify-between gap-4 py-8`}
      >
        <p className="label-caps text-muted-foreground">{t("landing.footer")}</p>
        <nav className="flex items-center gap-5">
          <Link
            to="/privacy"
            className="label-caps text-muted-foreground transition-colors hover:text-foreground"
          >
            {t("legal.privacy")}
          </Link>
          <Link
            to="/terms"
            className="label-caps text-muted-foreground transition-colors hover:text-foreground"
          >
            {t("legal.terms")}
          </Link>
          <Link
            to="/impressum"
            className="label-caps text-muted-foreground transition-colors hover:text-foreground"
          >
            {t("legal.impressum")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
