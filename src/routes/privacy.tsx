import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { useI18n } from "@/lib/i18n";
import { PRIVACY } from "@/lib/legal-content";

const DESCRIPTION =
  "How Listed handles your account data, lists and technical logs — what we collect, who processes it, and your GDPR rights.";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Listed" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Privacy Policy — Listed" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: "https://listed.fit/privacy" },
    ],
    links: [{ rel: "canonical", href: "https://listed.fit/privacy" }],
  }),
  component: PrivacyRoute,
});

function PrivacyRoute() {
  const { locale } = useI18n();
  return <LegalPage doc={PRIVACY[locale]} />;
}
