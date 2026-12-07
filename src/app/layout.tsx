import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
const sans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--sans",
  weight: "100 900",
});
const mono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--mono",
  weight: "100 900",
});
export const metadata: Metadata = {
  title: "AstroTrack · Night field guide",
  description:
    "Find tonight’s Moon, planets and meteor showers with local viewing windows and hourly cloud forecasts.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={sans.variable + " " + mono.variable}>{children}</body>
    </html>
  );
}
