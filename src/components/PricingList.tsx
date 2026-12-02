import { pricing, pricingGroups, startingPrice, type PricingGroup, type PricingLang } from "../data/pricing";

interface PricingListProps {
  group: PricingGroup;
  lang: PricingLang;
}

export function PricingList({ group, lang }: PricingListProps) {
  return (
    <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
      {pricingGroups[group].map(key => (
        <li key={key} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "4px 12px", alignItems: "baseline" }}>
          <span style={{ color: "var(--text-muted)", fontSize: 13 }}>{pricing[key].label[lang]}</span>
          <strong style={{ color: "var(--gold)", fontSize: 13, fontWeight: 700 }}>{startingPrice(key, lang)}</strong>
        </li>
      ))}
    </ul>
  );
}
