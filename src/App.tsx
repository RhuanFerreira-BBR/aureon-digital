import { lazy, Suspense, useEffect, useRef, useState, type ComponentProps, type ComponentType } from "react";
import { Route, Routes, useLocation, useParams } from "react-router-dom";

import { Nav } from "./components/Nav";
import { WhatsAppButton } from "./components/WhatsAppButton";
import { Hero } from "./components/Hero";
import { Marquee } from "./components/Marquee";
import { NotFoundPage } from "./pages/NotFoundPage";
import { localizedPath, routeLanguage } from "./lib/language";
import type { SiteLang } from "./lib/seo";

const HomeSections = lazy(() => import("./components/HomeSections").then(m => ({ default: m.HomeSections })));
const Footer = lazy(() => import("./components/Footer").then(m => ({ default: m.Footer })));
const CasesPage = lazy(() => import("./components/CasesPage").then(m => ({ default: m.CasesPage })));
const CaseDetailPage = lazy(() => import("./components/CaseDetailPage").then(m => ({ default: m.CaseDetailPage })));
const BlogPage = lazy(() => import("./components/BlogPage").then(m => ({ default: m.BlogPage })));
const PostDetailPage = lazy(() => import("./components/PostDetailPage").then(m => ({ default: m.PostDetailPage })));
const FaqPage = lazy(() => import("./pages/FaqPage").then(m => ({ default: m.FaqPage })));
const AboutPage = lazy(() => import("./pages/AboutPage").then(m => ({ default: m.AboutPage })));
const ServicesPage = lazy(() => import("./pages/ServicesPage").then(m => ({ default: m.ServicesPage })));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage").then(m => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import("./pages/TermsPage").then(m => ({ default: m.TermsPage })));

const lazyViews = {
  HomeSections, Footer, CasesPage, CaseDetailPage, BlogPage, PostDetailPage,
  FaqPage, AboutPage, ServicesPage, PrivacyPage, TermsPage,
};

type AppViews = { [K in keyof typeof lazyViews]: ComponentType<ComponentProps<(typeof lazyViews)[K]>> };
type Lang = SiteLang;

function HomePage({ lang, Sections }: { lang: Lang; Sections: AppViews["HomeSections"] }) {
  return (
    <main>
      <Hero key={lang} lang={lang} />
      <Marquee lang={lang} />
      <Suspense fallback={null}><Sections lang={lang} /></Suspense>
    </main>
  );
}

function CaseDetailRoute({ lang, Detail }: { lang: Lang; Detail: AppViews["CaseDetailPage"] }) {
  const { id = "" } = useParams();
  return <Detail lang={lang} id={id} />;
}

function PostDetailRoute({ lang, Detail }: { lang: Lang; Detail: AppViews["PostDetailPage"] }) {
  const { id = "" } = useParams();
  return <Detail lang={lang} slug={id} />;
}

function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? (window.scrollY / h) * 100 : 0);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return <div className="progress-bar" aria-hidden="true" style={{ width: `${progress}%` }} />;
}

function CursorGlow() {
  const [pos, setPos] = useState({ x: -300, y: -300 });

  useEffect(() => {
    const move = (e: MouseEvent) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", move, { passive: true });
    return () => window.removeEventListener("mousemove", move);
  }, []);

  return <div className="cursor-glow" aria-hidden="true" style={{ left: pos.x, top: pos.y }} />;
}

export default function App({ year, prerendered = false, views = lazyViews }: {
  year: number; prerendered?: boolean; views?: AppViews;
}) {
  const { pathname, hash } = useLocation();
  const currentMeta = useRef(prerendered ? pathname : null);
  const activeLang = routeLanguage(pathname);
  const path = (route: string) => localizedPath(route, activeLang);

  useEffect(() => {
    if (currentMeta.current === pathname) return;
    let active = true;
    void import("./lib/seo").then(({ applyPageMeta }) => {
      if (!active) return;
      applyPageMeta(pathname);
      currentMeta.current = pathname;
    });
    return () => { active = false; };
  }, [pathname]);

  useEffect(() => {
    if (hash) {
      requestAnimationFrame(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
      });
      return;
    }

    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--void)" }}>
      <a className="skip-link" href="#main-content">{activeLang === "pt" ? "Pular para o conteúdo" : "Skip to content"}</a>
      <ScrollProgress />
      <CursorGlow />
      <Nav lang={activeLang} />

      <div id="main-content" tabIndex={-1} style={{ flex: 1 }}>
        <Suspense fallback={null}><Routes>
          <Route path={path("/")} element={<HomePage lang={activeLang} Sections={views.HomeSections} />} />
          <Route path={path("/cases")} element={<views.CasesPage lang={activeLang} />} />
          <Route path={path("/cases/:id")} element={<CaseDetailRoute lang={activeLang} Detail={views.CaseDetailPage} />} />
          <Route path={path("/blog")} element={<views.BlogPage lang={activeLang} />} />
          <Route path={path("/blog/:id")} element={<PostDetailRoute lang={activeLang} Detail={views.PostDetailPage} />} />
          <Route path={path("/faq")} element={<views.FaqPage lang={activeLang} />} />
          <Route path={path("/about")} element={<views.AboutPage lang={activeLang} />} />
          <Route path={path("/services")} element={<views.ServicesPage lang={activeLang} />} />
          <Route path={path("/privacy")} element={<views.PrivacyPage lang={activeLang} />} />
          <Route path={path("/terms")} element={<views.TermsPage lang={activeLang} />} />
          <Route path="*" element={<NotFoundPage base={import.meta.env.BASE_URL} lang={activeLang} />} />
        </Routes></Suspense>
      </div>

      <WhatsAppButton lang={activeLang} />
      <Suspense fallback={null}><views.Footer lang={activeLang} year={year} /></Suspense>
    </div>
  );
}
