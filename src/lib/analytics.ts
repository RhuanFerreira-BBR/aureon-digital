declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export function trackEvent(event: "whatsapp_click" | "form_submit_click") {
  if (typeof window === "undefined") return;
  (window.dataLayer ??= []).push({ event });
}
