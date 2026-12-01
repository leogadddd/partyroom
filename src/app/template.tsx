import { ViewTransition } from "react";

/**
 * Re-mounts on every navigation. The browser's View Transitions cross-fade the
 * old screen into the new one (see .pr-vt-* in globals.css), so screens blend
 * instead of cutting. Browsers without support just switch instantly.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="pr-vt-in" exit="pr-vt-out" default="none">
      <div className="flex flex-1 flex-col">{children}</div>
    </ViewTransition>
  );
}
