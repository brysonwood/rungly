import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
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

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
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
  themeColor: "#f7f5f0",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth" className={`${inter.variable} ${mono.variable} ${display.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{if(localStorage.getItem('rungly-theme')==='dark'){document.documentElement.classList.add('dark')}}catch(e){}})()",
          }}
        />
      </head>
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
