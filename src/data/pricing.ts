export type PricingLang = "pt" | "en";

export const pricing = {
  landingPage: { label: { pt: "Landing page", en: "Landing page" }, brl: 3500, usd: 1200, monthly: false },
  institutionalSite: { label: { pt: "Site institucional", en: "Business website" }, brl: 6500, usd: 2500, monthly: false },
  shopifyCommerce: { label: { pt: "E-commerce Shopify", en: "Shopify e-commerce" }, brl: 12000, usd: 4000, monthly: false },
  technicalSeoAudit: { label: { pt: "Auditoria técnica de SEO", en: "Technical SEO audit" }, brl: 2500, usd: 1200, monthly: false },
  monthlySeo: { label: { pt: "SEO mensal", en: "Monthly SEO" }, brl: 2500, usd: 1200, monthly: true },
  geoDiagnosis: { label: { pt: "Diagnóstico GEO", en: "GEO diagnosis" }, brl: 2500, usd: 1000, monthly: false },
  monthlyGeo: { label: { pt: "GEO mensal", en: "Monthly GEO" }, brl: 3500, usd: 1500, monthly: true },
} as const;

export type PricingKey = keyof typeof pricing;
export type PricingGroup = "web-design" | "seo" | "geo";

export const pricingGroups: Record<PricingGroup, readonly PricingKey[]> = {
  "web-design": ["landingPage", "institutionalSite", "shopifyCommerce"],
  seo: ["technicalSeoAudit", "monthlySeo"],
  geo: ["geoDiagnosis", "monthlyGeo"],
};

export function formatPrice(key: PricingKey, lang: PricingLang) {
  const item = pricing[key];
  const amount = lang === "pt" ? item.brl : item.usd;
  const locale = lang === "pt" ? "pt-BR" : "en-US";
  const currency = lang === "pt" ? "R$" : "US$";
  const formatted = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(amount);
  return `${currency} ${formatted}`;
}

export function startingPrice(key: PricingKey, lang: PricingLang) {
  const period = pricing[key].monthly ? (lang === "pt" ? "/mês" : "/month") : "";
  return `${lang === "pt" ? "A partir de" : "From"} ${formatPrice(key, lang)}${period}`;
}
