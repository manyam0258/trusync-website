import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Analytics } from "@/components/analytics/Consent";
import { siteBranding } from "@/lib/brand";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

const DEFAULT_ICON = "/Trusync-icon-tinified.png";

// The browser icon comes from Site settings in the admin, with the shipped icon as the fallback.
export async function generateMetadata(): Promise<Metadata> {
  const { favicon } = await siteBranding();
  const icon = favicon ?? DEFAULT_ICON;
  return {
  metadataBase: new URL("https://trusync.in"),
  alternates: {
    canonical: "./",
  },
  title: "ERPNext Services & Frappe Partner in Hyderabad | TruSync",
  description: "TruSync is a certified Frappe and ERPNext partner in Hyderabad, Telangana. We deliver custom ERP implementation, CRM integrations, and smart AI workflow automation for SMEs.",
  icons: {
    icon,
    shortcut: icon,
    apple: icon,
  },
  verification: {
    yandex: 'cf9f73defc0eba11',
  },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const brand = await siteBranding();
  return (
    <html lang="en" className="scroll-smooth motion-reduce:scroll-auto">
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} antialiased font-sans flex flex-col min-h-screen`}
      >
        <Header logo={brand.logo} />
        <main className="flex-grow">
          {children}
        </main>
        <Footer logo={brand.footerLogo} />
        <Analytics
          posthogKey={process.env.NEXT_PUBLIC_POSTHOG_KEY ?? ""}
          posthogHost={process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com"}
        />
        {/*
          AnythingLLM Chat Widget
          Lazy-loaded so the slow/hanging anythingllm.tridasa.cloud host
          cannot block the document `load` event (and thus page reload time
          and `page.goto({ waitUntil: 'load' })`).
        */}
        <Script
          id="anythingllm-chat-widget"
          strategy="lazyOnload"
          src="https://anythingllm.tridasa.cloud/embed/anythingllm-chat-widget.min.js"
          data-embed-id="3db2db9f-6b4c-40d5-9a17-5bc3b04f301d"
          data-base-api-url="https://anythingllm.tridasa.cloud/api/embed"
        />
      </body>
    </html>
  );
}
