import { SITE } from "@/lib/site";

/** Permite "Adicionar ao ecrã principal" no telemóvel (PWA). */
export default function manifest() {
  return {
    name: `${SITE.name} — lista de compras`,
    short_name: SITE.name,
    description: SITE.description,
    start_url: "/app",
    display: "standalone",
    background_color: "#fff8f1",
    theme_color: "#fff8f1",
    lang: "pt-PT",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
