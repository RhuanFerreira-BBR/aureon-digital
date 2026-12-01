import { localizedPath } from "../lib/language";

export function NotFoundPage({ base }: { base: string }) {
  return (
    <main style={{ padding: "clamp(72px, 15vh, 200px) 24px", textAlign: "center" }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontSize: 80, color: "var(--gold)", marginBottom: 16 }}>404</h1>
      <p lang="pt-BR" style={{ color: "var(--text-muted)", fontSize: 18 }}>Página não encontrada.</p>
      <p lang="en" style={{ color: "var(--text-muted)", fontSize: 18 }}>Page not found.</p>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 16, marginTop: 24 }}>
        <a className="btn-outline" lang="pt-BR" href={base}>Voltar ao início</a>
        <a className="btn-outline" lang="en" href={`${base.replace(/\/$/, "")}${localizedPath("/", "en")}`}>Back to home</a>
      </div>
    </main>
  );
}
