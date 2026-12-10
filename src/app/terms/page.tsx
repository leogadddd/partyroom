import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { TERMS } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The rules for using Partyroom, in plain English.",
  alternates: { canonical: "/terms" },
};

export default function Page() {
  return <LegalPage kind="terms" title="Terms of use" intro={TERMS.intro} sections={TERMS.sections} />;
}
