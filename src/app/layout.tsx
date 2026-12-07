import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { TopNavProgress } from "@/components/ui/TopNavProgress";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { I18nProvider } from "@/components/providers/I18nProvider";
import { LOCALE_COOKIE_NAME, normalizeLocale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Optik Nusantara — Kacamata, Lensa Resep & Lab Optik",
  description: "Platform e-commerce & manajemen lab optik multi-cabang",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialLocale = normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);

  return (
    <html lang={initialLocale}>
      <body className="min-h-screen bg-[#FAF8F5] text-[#1C2420] font-sans antialiased">
        <I18nProvider initialLocale={initialLocale}>
          <Suspense fallback={null}>
            <TopNavProgress />
          </Suspense>
          <SiteHeader />
          {children}
          <ToastContainer />
        </I18nProvider>
      </body>
    </html>
  );
}
