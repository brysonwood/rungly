import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { CommandPalette } from "@/components/site/CommandPalette";
import { ToastProvider } from "@/components/ui/toast";
import { StoreHydrator } from "@/components/site/StoreHydrator";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://rungly.io"),
  title: {
    default: "Rungly — LeetCode for Controls Engineering",
    template: "%s · Rungly",
  },
  description:
    "Solve real PLC problems, debug ladder logic and Structured Text, and simulate live plants in your browser. The modern training ground for controls and industrial automation engineers.",
  keywords: [
    "PLC",
    "ladder logic",
    "structured text",
    "controls engineering",
    "Allen-Bradley",
    "Logix",
    "automation",
    "LeetCode",
    "interview prep",
  ],
  authors: [{ name: "Bryson Wood", url: "https://github.com/brysonwood" }],
  openGraph: {
    title: "Rungly — LeetCode for Controls Engineering",
    description:
      "A browser-based PLC IDE, deterministic scan-cycle simulator, and competitive problem platform for automation engineers.",
    url: "https://rungly.io",
    siteName: "Rungly",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rungly — LeetCode for Controls Engineering",
    description: "Real PLC problems. Real scan cycles. Zero installs.",
  },
};

export const viewport: Viewport = {
  themeColor: "#070A11",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <ToastProvider>
          <StoreHydrator />
          <Navbar />
          <CommandPalette />
          <main>{children}</main>
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}
