import { Fredoka, Geist, Nunito } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { SITE } from "@/lib/site";
import { DEFAULT_THEME, themeBootScript } from "@/lib/theme";
import "./globals.css";

// Fontes dos temas: Geist (Moderno), Nunito + Fredoka (Cartoon).
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], weight: ["500", "600"] });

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
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
