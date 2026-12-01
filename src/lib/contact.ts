export const contactEmail = {
  en: "contact@aureondigital.co",
  pt: "contato@aureondigital.co",
} as const;

export type ContactLang = keyof typeof contactEmail;

export const whatsappNumber = "5551994041001";

export const whatsappMessage = {
  pt: "Olá! Vim pelo site da AUREON e quero falar sobre um projeto.",
  en: "Hi! I found AUREON's website and I'd like to talk about a project.",
} as const;

export function whatsappHref(lang: ContactLang) {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage[lang])}`;
}

export function contactHref(lang: ContactLang, subject?: string, body?: string) {
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body.replace(/\r\n|\r|\n/g, "\r\n"));

  const query = params.toString().replace(/\+/g, "%20");
  return `mailto:${contactEmail[lang]}${query ? `?${query}` : ""}`;
}
