import type { Metadata } from "next";
import { Geist, Geist_Mono, Manrope, Playfair_Display, Space_Grotesk } from "next/font/google";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { publicSettings } from "@/lib/website-settings";
import "./globals.css";
import "./editorial.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], style: ["normal", "italic"] });
const space = Space_Grotesk({ variable: "--font-space", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const settings = await publicSettings();
  return { title: settings.name, description: settings.homeDescription };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${manrope.variable} ${playfair.variable} ${space.variable} h-full antialiased`}
    >
      {/* Browser extensions can attach attributes to the body before hydration. */}
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <SiteChrome><Header/></SiteChrome>
        <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col">{children}</main>
        <SiteChrome><Footer/></SiteChrome>
      </body>
    </html>
  );
}
