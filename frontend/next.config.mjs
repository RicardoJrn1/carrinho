/** @type {import('next').NextConfig} */

// O frontend encaminha /api/* para o backend Java, evitando problemas de CORS
// e permitindo trocar o endereço do backend só com a variável BACKEND_URL.
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8080";

const nextConfig = {
  // Não há página inicial: "/" abre o login (quem já tem sessão segue logo para /app).
  async redirects() {
    return [{ source: "/", destination: "/entrar", permanent: false }];
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;
