import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { useI18n } from "@/lib/i18n";
import { TERMS } from "@/lib/legal-content";

const DESCRIPTION =
  "The terms for using Listed: accounts, your content, shared links, acceptable use, and the limits of third-party product data.";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Listed" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Terms of Service — Listed" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: "https://listed.fit/terms" },
    ],
    links: [{ rel: "canonical", href: "https://listed.fit/terms" }],
  }),
  component: TermsRoute,
});

function TermsRoute() {
  const { locale } = useI18n();
  return <LegalPage doc={TERMS[locale]} />;
}
