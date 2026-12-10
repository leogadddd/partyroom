import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { PRIVACY } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Partyroom stores, who can see it, and how long it's kept. No accounts, no ads, no tracking.",
  alternates: { canonical: "/privacy" },
};

export default function Page() {
  return <LegalPage kind="privacy" title="Privacy policy" intro={PRIVACY.intro} sections={PRIVACY.sections} />;
}
