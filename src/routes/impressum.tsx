import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";

const DESCRIPTION =
  "Legal notice for Listed under § 5 DDG: operator details, contact address and responsible party.";

export const Route = createFileRoute("/impressum")({
  head: () => ({
    meta: [
      { title: "Impressum — Listed" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Impressum — Listed" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: "https://listed.fit/impressum" },
    ],
    links: [{ rel: "canonical", href: "https://listed.fit/impressum" }],
  }),
  component: ImpressumPage,
});

function ImpressumPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader containerClassName="mx-auto max-w-3xl px-5" />

      <main className="mx-auto max-w-3xl px-5 pb-20 pt-12">
        <h1 className="text-4xl sm:text-5xl">Impressum</h1>

        <div className="mt-12 space-y-10 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="text-2xl text-foreground">Angaben gemäß § 5 DDG</h2>
            <p className="mt-3">
              Ana Soares
              <br />
              Billstedter Hauptstrasse 98
              <br />
              22117 Hamburg
              <br />
              Germany
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-foreground">Kontakt</h2>
            <p className="mt-3">
              E-Mail:{" "}
              <a
                href="mailto:hello@listed.fit"
                className="underline decoration-border underline-offset-4 hover:text-foreground"
              >
                hello@listed.fit
              </a>
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-foreground">
              Verantwortlich für den Inhalt nach § 55 Abs. 2 RStV
            </h2>
            <p className="mt-3">Ana Soares, Billstedter Hauptstrasse 98, 22117 Hamburg</p>
          </section>

          <section>
            <h2 className="text-2xl text-foreground">EU-Streitschlichtung</h2>
            <p className="mt-3">
              Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS)
              bereit:{" "}
              <a
                href="https://ec.europa.eu/consumers/odr/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-border underline-offset-4 hover:text-foreground"
              >
                https://ec.europa.eu/consumers/odr/
              </a>
              . Wir sind nicht verpflichtet und nicht bereit, an Streitbeilegungsverfahren vor einer
              Verbraucherschlichtungsstelle teilzunehmen.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
