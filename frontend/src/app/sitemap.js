import { SITE } from "@/lib/site";

export default function sitemap() {
  const now = new Date();
  return [
    { url: `${SITE.url}/entrar`, lastModified: now, changeFrequency: "yearly", priority: 1 },
    { url: `${SITE.url}/criar-conta`, lastModified: now, changeFrequency: "yearly", priority: 0.6 },
  ];
}
