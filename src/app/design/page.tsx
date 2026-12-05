import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DataSection, CardsSection, MoneySection } from "./_showcase/DataMoney";
import { ColourSection, SpaceSection, TypographySection } from "./_showcase/Foundations";
import { SECTIONS } from "./_showcase/layout-parts";
import { OverlaysSection, PwaSection, StatesSection } from "./_showcase/OverlaysStates";
import { ActionsSection, DisplaySection, FormsSection } from "./_showcase/Primitives";
import { DesignToolbar } from "./_showcase/Toolbar";

export const metadata: Metadata = { title: "Design system" };

/** Dev-only, unless explicitly enabled for a production build (E2E, screenshots, review). */
function isEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.PV_ENABLE_DESIGN_PAGE === "1";
}

/**
 * Living style page: every token, primitive, overlay and state in the current theme and design
 * direction. Synthetic data only.
 */
export default function DesignPage() {
  if (!isEnabled()) notFound();

  return (
    <>
      <DesignToolbar />
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-24 focus:outline-none sm:px-6 lg:px-10">
        <div className="pt-10 pb-8 md:pt-14">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-text">Design system</h1>
          <p className="mt-2 max-w-prose text-base text-muted">
            Every component and state, live. Switch theme and direction above to compare A · Quiet Ledger,
            B · Instrument and C · Atelier.
          </p>
          <nav aria-label="Sections" className="mt-8">
            <ul className="flex flex-wrap gap-x-1 gap-y-1">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="inline-flex min-h-touch items-center rounded-md px-3 text-sm text-muted transition-colors duration-[var(--pv-dur-fast)] ease-pv hover:bg-sunken hover:text-text"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <TypographySection />
        <ColourSection />
        <SpaceSection />
        <ActionsSection />
        <FormsSection />
        <DisplaySection />
        <DataSection />
        <MoneySection />
        <CardsSection />
        <OverlaysSection />
        <StatesSection />
        <PwaSection />
      </main>
    </>
  );
}
