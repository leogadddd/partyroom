/**
 * Re-mounts on every navigation, so each page fades up as one piece:
 * background, cards and text together (see .pr-page in globals.css).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="pr-page flex flex-1 flex-col">{children}</div>;
}
