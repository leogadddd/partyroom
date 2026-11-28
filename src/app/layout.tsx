import type { Metadata, Viewport } from "next";
import { Fredoka, Gochi_Hand, Nunito } from "next/font/google";
import Script from "next/script";
import { NextIntlClientProvider } from "next-intl";
import { MotionRoot } from "@/components/MotionRoot";
import { siteUrl } from "@/lib/site";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], weight: ["500", "600", "700"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
const gochi = Gochi_Hand({ variable: "--font-gochi", subsets: ["latin"], weight: "400" });

const description = "Secret Santa and party games on everyone's phone. Make a room, share the QR code, play. No app, no sign-up.";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: "Partyroom: party games on everyone's phone", template: "%s · Partyroom" },
  description,
  applicationName: "Partyroom",
  keywords: ["secret santa", "secret santa generator", "party games", "gift exchange", "name draw", "game night", "no sign-up"],
  openGraph: { type: "website", siteName: "Partyroom", title: "Partyroom: party games on everyone's phone", description, locale: "en_US" },
  twitter: { card: "summary_large_image", title: "Partyroom: party games on everyone's phone", description },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff7ec" },
    { media: "(prefers-color-scheme: dark)", color: "#141414" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable} ${gochi.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="paper flex min-h-full flex-col">
        <Script id="theme" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        <NextIntlClientProvider>
          <MotionRoot>{children}</MotionRoot>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
