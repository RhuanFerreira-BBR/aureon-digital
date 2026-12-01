interface BrandLogoProps {
  markSize?: number;
}

export function BrandLogo({ markSize = 40 }: BrandLogoProps) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
      <img src={`${import.meta.env.BASE_URL}aureon-mark.svg`} width={markSize} height={markSize} alt="" />

      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1, gap: 1 }}>
        <span style={{
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          fontSize: 16,
          letterSpacing: "0.18em",
          color: "var(--text)",
          textTransform: "uppercase",
        }}>
          AUREON
        </span>
        <span style={{
          fontFamily: "var(--font-body)",
          fontWeight: 400,
          fontSize: 8,
          letterSpacing: "0.22em",
          color: "var(--gold)",
          textTransform: "uppercase",
          opacity: 0.8,
        }}>
          Digital Agency
        </span>
      </div>
    </div>
  );
}
