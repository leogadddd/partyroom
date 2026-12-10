import type { ReactNode } from "react";

/**
 * The one-screen frame every quick tool uses: header, a stage that takes all
 * the space left, then the controls. Two columns on wider screens.
 */
export function ToolScreen({ top, stage, controls, bottom }: { top: ReactNode; stage: ReactNode; controls: ReactNode; bottom?: ReactNode }) {
  return (
    <main className="pr-enter mx-auto flex h-dvh w-full max-w-md flex-col overflow-x-hidden overflow-y-auto px-4 md:max-w-5xl md:px-8">
      {top}
      <div className="flex min-h-0 flex-1 flex-col gap-3 pb-3 md:grid md:grid-cols-[1.3fr_1fr] md:items-stretch md:gap-8 md:pb-8">
        {/* The stage is pinned inside its card, so it takes the space left over instead of growing the page. */}
        <section className="card relative min-h-56 flex-1 overflow-hidden bg-cream-deep">
          <div className="absolute inset-3">{stage}</div>
        </section>
        <div className="shrink-0 md:flex md:flex-col md:justify-center">{controls}</div>
      </div>
      {bottom}
    </main>
  );
}
