import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site";
import { Sticker } from "@/components/ui";
import { CONTACT_EMAIL, LEGAL_UPDATED, type LegalSection } from "@/lib/legal";

/** Terms and privacy share one calm, readable page: numbered sections, plain words. */
export function LegalPage({ kind, title, intro, sections }: { kind: "terms" | "privacy"; title: string; intro: string; sections: LegalSection[] }) {
  const other = kind === "terms" ? { href: "/privacy", label: "Privacy policy" } : { href: "/terms", label: "Terms of use" };
  const updated = new Date(`${LEGAL_UPDATED}T00:00:00Z`).toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-10 pb-20 md:px-8 md:pt-16">
        <Sticker tilt={-3} color={kind === "terms" ? "bg-sky" : "bg-mint"}>
          the small print, in big letters
        </Sticker>
        <h1 className="mt-4 font-display text-5xl font-bold md:text-6xl">{title}</h1>
        <p className="mt-2 text-sm font-bold text-ink-soft">Last updated {updated}</p>
        <p className="mt-6 text-lg font-semibold">{intro}</p>

        <nav aria-label="On this page" className="mt-8 rounded-2xl border-[3px] border-edge bg-white p-4 shadow-pop-sm">
          <p className="label">On this page</p>
          <ol className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
            {sections.map((s, i) => (
              <li key={s.title}>
                <a href={`#s${i + 1}`} className="font-semibold text-ink-soft hover:text-ink">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-10">
          {sections.map((s, i) => (
            <section key={s.title} id={`s${i + 1}`} className="scroll-mt-24">
              <h2 className="flex items-center gap-3 font-display text-2xl font-bold">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border-[3px] border-edge bg-butter text-lg">{i + 1}</span>
                {s.title}
              </h2>
              <div className="mt-3 space-y-3 pl-12 leading-relaxed font-medium">
                {s.body?.map((p) => <p key={p}>{p}</p>)}
                {s.list && (
                  <ul className="list-disc space-y-1.5 pl-5 marker:text-orange">
                    {s.list.map((li) => (
                      <li key={li}>{li}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-14 rounded-2xl border-[3px] border-dashed border-edge/40 p-5 font-semibold">
          {CONTACT_EMAIL ? (
            <p>
              Questions? Email{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="underline decoration-2 underline-offset-2">
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          ) : null}
          <p className={CONTACT_EMAIL ? "mt-2" : ""}>
            See also our{" "}
            <Link href={other.href} className="underline decoration-2 underline-offset-2">
              {other.label}
            </Link>
            .
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
