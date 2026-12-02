import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Services } from "./Services";
import { Process } from "./Process";
import { CaseProof } from "./CaseProof";
import { Contact } from "./Contact";
import type { SiteLang } from "../lib/seo";

export function HomeSections({ lang }: { lang: SiteLang }) {
  const { hash } = useLocation();

  // On client navigation the target may mount after the route's scroll effect.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [hash]);

  return (
    <>
      <Services lang={lang} />
      <Process lang={lang} />
      <CaseProof lang={lang} />
      <Contact lang={lang} />
    </>
  );
}
