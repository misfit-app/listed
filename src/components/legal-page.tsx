import { SiteHeader } from "@/components/site-header";
import type { LegalDoc } from "@/lib/legal-content";

export function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <div className="min-h-screen">
      <SiteHeader containerClassName="mx-auto max-w-3xl px-5" />

      <main className="mx-auto max-w-3xl px-5 pb-20 pt-12">
        <h1 className="text-4xl sm:text-5xl">{doc.title}</h1>
        <p className="label-caps mt-4 text-muted-foreground">{doc.updated}</p>

        <div className="mt-12 space-y-10">
          {doc.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-2xl">{section.heading}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {paragraph}
                </p>
              ))}
              {section.bullets ? (
                <ul className="mt-3 space-y-2">
                  {section.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="border-l border-border pl-4 text-sm leading-relaxed text-muted-foreground"
                    >
                      {bullet}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
