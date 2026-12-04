import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LanguageProvider } from "@/components/language-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { themeInitScript } from "@/lib/theme";
import { defaultLocale } from "@/lib/i18n";
import "./globals.css";
import "./product.css";
import "./themes.css";
import "./usability.css";
import "./fonts.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ??
      "https://floral-ai-pi.vercel.app",
  ),
  title: "FloralAI — Telegram-помощник для цветочного магазина",
  description:
    "Каталог букетов, ответы клиентам и заявки из Telegram в одном кабинете. 7 дней бесплатно, затем от 9 950 ₸ в месяц. Оплата через Kaspi.",
  openGraph: {
    title: "FloralAI | Умный помощник для вашего бизнеса",
    description:
      "Помогайте каждому клиенту, подбирайте букеты и принимайте заказы.",
    siteName: "FloralAI",
    locale: "ru_RU",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FloralAI | Умный помощник для вашего бизнеса",
    description:
      "Отвечайте на вопросы, принимайте заявки и записывайте клиентов круглосуточно.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      suppressHydrationWarning
      data-theme="light"
      lang={defaultLocale}
      data-scroll-behavior="smooth"
      className="h-full antialiased"
    >
      <head>
        <script id="floralai-theme" dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider><LanguageProvider>{children}</LanguageProvider></ThemeProvider>
      </body>
    </html>
  );
}
