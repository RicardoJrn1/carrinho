/** @type {import('next').NextConfig} */

// O frontend encaminha /api/* para o backend Java, evitando problemas de CORS
// e permitindo trocar o endereço do backend só com a variável BACKEND_URL.
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8080";

const nextConfig = {
  // Não há página inicial: "/" abre o login (quem já tem sessão segue logo para /app).
  async redirects() {
    return [{ source: "/", destination: "/entrar", permanent: false }];
  },
  // O service worker tem de ser sempre o mais recente (as versões novas da app chegam por ele).
  async headers() {
    return [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] }];
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;
