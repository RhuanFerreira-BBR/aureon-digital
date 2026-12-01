import { useState } from "react";
import { contactHref } from "../lib/contact";
import { faqCopy } from "../lib/faq";

interface FaqPageProps {
  lang: "en" | "pt";
}

export function FaqPage({ lang }: FaqPageProps) {
  const tx = faqCopy[lang];
  const [activeCategory, setActiveCategory] = useState(lang === "en" ? "All" : "Todos");
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  // Map EN cats to PT and vice versa for filtering
  const catMap: Record<string, string> = {
    "Web Design": "Web Design",
    "SEO": "SEO",
    "GEO": "GEO",
    "Pricing": "Preços",
    "Process": "Processo",
    "Preços": "Pricing",
    "Processo": "Process",
  };

  const filteredFaqs = activeCategory === (lang === "en" ? "All" : "Todos")
    ? tx.faqs
    : tx.faqs.filter((f) => f.cat === activeCategory || f.cat === catMap[activeCategory]);

  return (
    <main style={{ paddingTop: 120, paddingBottom: 100 }}>
      {/* Hero */}
      <section style={{ textAlign: "center", padding: "60px 24px 80px" }}>
        <span style={{
          display: "inline-block",
          background: "rgba(212,160,23,0.1)",
          border: "1px solid rgba(212,160,23,0.3)",
          color: "var(--gold)",
          fontSize: 11,
          fontFamily: "var(--font-body)",
          fontWeight: 600,
          letterSpacing: "0.15em",
          textTransform: "uppercase",
          padding: "6px 16px",
          borderRadius: 100,
          marginBottom: 24,
        }}>
          {tx.badge}
        </span>
        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(36px, 6vw, 72px)",
          color: "var(--text)",
          margin: "0 0 20px",
          lineHeight: 1.05,
        }}>
          {tx.title}
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: 18, maxWidth: 540, margin: "0 auto", lineHeight: 1.6 }}>
          {tx.subtitle}
        </p>
      </section>

      {/* Category Filter */}
      <section style={{ maxWidth: 840, margin: "0 auto", padding: "0 24px 48px" }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginBottom: 56 }}>
          {tx.categories.map((cat) => (
            <button
              key={cat}
              onClick={() => { setActiveCategory(cat); setOpenIndex(null); }}
              style={{
                padding: "8px 20px",
                borderRadius: 100,
                border: activeCategory === cat ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.1)",
                background: activeCategory === cat ? "rgba(212,160,23,0.12)" : "transparent",
                color: activeCategory === cat ? "var(--gold)" : "var(--text-muted)",
                fontSize: 13,
                fontFamily: "var(--font-body)",
                fontWeight: 500,
                cursor: "pointer",
                transition: "all 0.2s",
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* FAQ List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {filteredFaqs.map((faq, i) => (
            <div
              key={i}
              style={{
                border: "1px solid",
                borderColor: openIndex === i ? "rgba(212,160,23,0.3)" : "rgba(255,255,255,0.06)",
                borderRadius: 10,
                overflow: "hidden",
                background: openIndex === i ? "rgba(212,160,23,0.04)" : "rgba(255,255,255,0.02)",
                transition: "all 0.2s",
                marginBottom: 4,
              }}
            >
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                aria-expanded={openIndex === i}
                style={{
                  width: "100%",
                  padding: "20px 24px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  textAlign: "left",
                  gap: 16,
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12, flex: 1 }}>
                  <span style={{
                    display: "inline-block",
                    background: "rgba(212,160,23,0.1)",
                    color: "var(--gold)",
                    fontSize: 10,
                    fontFamily: "var(--font-body)",
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    padding: "3px 8px",
                    borderRadius: 4,
                    whiteSpace: "nowrap",
                    marginTop: 2,
                    flexShrink: 0,
                  }}>
                    {faq.cat}
                  </span>
                  <span style={{ fontFamily: "var(--font-body)", fontSize: 16, fontWeight: 600, color: "var(--text)", lineHeight: 1.4 }}>
                    {faq.q}
                  </span>
                </div>
                <span style={{
                  color: "var(--gold)",
                  fontSize: 20,
                  fontWeight: 300,
                  flexShrink: 0,
                  transform: openIndex === i ? "rotate(45deg)" : "rotate(0deg)",
                  transition: "transform 0.25s",
                  lineHeight: 1,
                }}>
                  +
                </span>
              </button>
              <div hidden={openIndex !== i} style={{ padding: "0 24px 20px 24px", paddingLeft: 60 }}>
                <p style={{ color: "var(--text-muted)", fontSize: 15, lineHeight: 1.7, margin: 0 }}>
                  {faq.a}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ textAlign: "center", padding: "60px 24px 0" }}>
        <div style={{
          maxWidth: 540,
          margin: "0 auto",
          padding: "48px 40px",
          background: "rgba(212,160,23,0.05)",
          border: "1px solid rgba(212,160,23,0.15)",
          borderRadius: 16,
        }}>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: 32, color: "var(--text)", marginBottom: 12 }}>
            {lang === "en" ? "Still have questions?" : "Ainda tem dúvidas?"}
          </h3>
          <p style={{ color: "var(--text-muted)", fontSize: 15, marginBottom: 28, lineHeight: 1.6 }}>
            {lang === "en"
              ? "Talk to us directly. No sales pressure, just straight answers."
              : "Fale com a gente diretamente. Sem pressão de venda, só respostas diretas."}
          </p>
          <a
            href={contactHref(lang)}
            style={{
              display: "inline-block",
              padding: "14px 32px",
              background: "var(--gold)",
              color: "#08090F",
              fontFamily: "var(--font-body)",
              fontWeight: 700,
              fontSize: 14,
              letterSpacing: "0.05em",
              borderRadius: 8,
              textDecoration: "none",
              transition: "opacity 0.2s",
            }}
          >
            {lang === "en" ? "Send us a message" : "Enviar mensagem"}
          </a>
        </div>
      </section>
    </main>
  );
}
