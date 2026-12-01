import type { SiteLang } from "./seo";

export const siteLanguages = ["pt", "en"] as const;
export const sitePages = ["/", "/services", "/about", "/faq", "/cases", "/blog", "/privacy", "/terms"] as const;

const englishPrefix = /^\/en(?=\/|[?#]|$)/i;

export function routeLanguage(pathname: string): SiteLang {
  return englishPrefix.test(pathname) ? "en" : "pt";
}

export function localPath(pathname: string): string {
  return pathname.replace(englishPrefix, "") || "/";
}

export function localizedPath(path: string, lang: SiteLang): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;

  const local = localPath(path);
  const route = /^[?#]/.test(local) ? `/${local}` : local;
  return lang === "en" ? `/en${route}` : route;
}
