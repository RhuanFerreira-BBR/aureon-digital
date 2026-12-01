import { localizedPath } from "../lib/language";
import type { SiteLang } from "../lib/seo";

const copy = {
  pt: { message: "Página não encontrada.", home: "Voltar ao início" },
  en: { message: "Page not found.", home: "Back to home" },
};

export function NotFoundPage({ base, lang }: { base: string; lang: SiteLang }) {
  const text = copy[lang];
  const home = `${base.replace(/\/$/, "")}${localizedPath("/", lang)}`;
  return (
    <main style={{ padding: "clamp(72px, 15vh, 200px) 24px", textAlign: "center" }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontSize: 80, color: "var(--gold)", marginBottom: 16 }}>404</h1>
      <p style={{ color: "var(--text-muted)", fontSize: 18 }}>{text.message}</p>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 16, marginTop: 24 }}>
        <a className="btn-outline" href={home}>{text.home}</a>
      </div>
    </main>
  );
}
