import type { Metadata } from "next";
import { Fredoka, Nunito } from "next/font/google";
import { BRAND_NAME } from "@/app/_components/brand";
import "./globals.css";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
});

// Misma base que usan los links de invitación y de recuperación (SPEC 34).
const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: `${BRAND_NAME} · Guardería Sala Soles`,
    template: `%s · ${BRAND_NAME}`,
  },
  description: "Guardería · Sala Soles",
  openGraph: {
    type: "website",
    siteName: BRAND_NAME,
    locale: "es_ES",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${fredoka.variable} ${nunito.variable} h-full antialiased`}
      // Las extensiones de navegador (p. ej. Dark Reader) inyectan atributos
      // en <html> antes de hidratar; evita el mismatch sin ocultar otros.
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
