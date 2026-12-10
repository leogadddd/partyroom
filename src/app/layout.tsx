import type { Metadata, Viewport } from "next";
import { Fredoka, Gochi_Hand, Nunito } from "next/font/google";
import Script from "next/script";
import { NextIntlClientProvider } from "next-intl";
import { MotionRoot } from "@/components/MotionRoot";
import { FloatingDoodles } from "@/components/ui";
import { siteUrl } from "@/lib/site";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], weight: ["500", "600", "700"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
const gochi = Gochi_Hand({ variable: "--font-gochi", subsets: ["latin"], weight: "400" });

const title = "Partyroom: free Secret Santa generator & party games";
const description =
  "Free online Secret Santa generator and party games on everyone's phone. Make a room, share the QR code, draw names with wishlists and exclusions. No app, no sign-up.";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: title, template: "%s · Partyroom" },
  description,
  applicationName: "Partyroom",
  keywords: [
    "secret santa",
    "secret santa generator",
    "online secret santa",
    "secret santa app",
    "gift exchange",
    "name draw",
    "monito monita",
    "party games",
    "game night",
    "no sign-up",
  ],
  category: "games",
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  // No url here: every page would inherit it, and Messenger/Facebook open og:url when the preview card is tapped,
  // so private /p and /h links would send people to the home page. Public pages set their own.
  openGraph: { type: "website", siteName: "Partyroom", title, description, locale: "en_US" },
  twitter: { card: "summary_large_image", title, description },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#fff7ec",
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
          {/* One doodle layer for the whole screen, behind every page. */}
          <FloatingDoodles screen />
          <MotionRoot>{children}</MotionRoot>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
