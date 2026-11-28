import type { Metadata, Viewport } from "next";
import { Fredoka, Gochi_Hand, Nunito } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { MotionRoot } from "@/components/MotionRoot";
import "./globals.css";

const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], weight: ["500", "600", "700"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
const gochi = Gochi_Hand({ variable: "--font-gochi", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Partyroom",
  description: "Party games on everyone's phone. No install, no accounts.",
};

export const viewport: Viewport = {
  themeColor: "#fff7ec",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable} ${gochi.variable} h-full antialiased`}>
      <body className="paper flex min-h-full flex-col">
        <NextIntlClientProvider>
          <MotionRoot>{children}</MotionRoot>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
