import localFont from "next/font/local";
import ServiceWorker from "@/components/layout/ServiceWorker";
import { ActivityProvider } from "@/context/ActivityContext";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { SITE } from "@/lib/site";
import { DEFAULT_THEME, themeBootScript } from "@/lib/theme";
import "./globals.css";

// Fontes dos temas, guardadas no projeto (app/fonts, licença OFL) para o build não depender da internet:
// Geist (Moderno), Nunito + Fredoka (Cartoon). Todas são "variáveis" (um ficheiro serve todos os pesos).
const geist = localFont({ src: "./fonts/geist.woff2", variable: "--font-geist", weight: "100 900", display: "swap" });
const nunito = localFont({ src: "./fonts/nunito.woff2", variable: "--font-nunito", weight: "200 1000", display: "swap" });
const fredoka = localFont({ src: "./fonts/fredoka.woff2", variable: "--font-fredoka", weight: "300 700", display: "swap" });

export const metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — lista de compras da família`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [
    "lista de compras",
    "lista de supermercado",
    "Pingo Doce",
    "Continente",
    "Intermarché",
    "Lidl",
    "comparar preços",
    "Portugal",
  ],
  openGraph: {
    type: "website",
    locale: "pt_PT",
    siteName: SITE.name,
    title: `${SITE.name} — lista de compras da família`,
    description: SITE.description,
  },
  appleWebApp: { capable: true, title: SITE.name, statusBarStyle: "default" },
};

export const viewport = {
  themeColor: "#f6f6f4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="pt-PT"
      data-theme={DEFAULT_THEME}
      className={`${geist.variable} ${nunito.variable} ${fredoka.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Aplica o tema guardado antes de desenhar a página */}
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="antialiased">
        <ThemeProvider>
          <ActivityProvider>
            <AuthProvider>
              <LanguageProvider>{children}</LanguageProvider>
            </AuthProvider>
          </ActivityProvider>
        </ThemeProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
