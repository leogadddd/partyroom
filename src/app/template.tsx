import { ViewTransition } from "react";

/**
 * Re-mounts on every navigation, so each page slides in. Links tagged
 * "nav-forward" / "nav-back" pick a direction; anything else gets a soft rise.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const kinds = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page" };
  return (
    <ViewTransition enter={kinds} exit={kinds} default="none">
      <div className="flex flex-1 flex-col">{children}</div>
    </ViewTransition>
  );
}
