import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App";
import { HomeSections } from "./components/HomeSections";
import { Footer } from "./components/Footer";
import { CasesPage } from "./components/CasesPage";
import { CaseDetailPage } from "./components/CaseDetailPage";
import { BlogPage } from "./components/BlogPage";
import { PostDetailPage } from "./components/PostDetailPage";
import { FaqPage } from "./pages/FaqPage";
import { AboutPage } from "./pages/AboutPage";
import { ServicesPage } from "./pages/ServicesPage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { TermsPage } from "./pages/TermsPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import type { SiteLang } from "./lib/seo";

// The server renders every view directly. The client hydrates these same
// Suspense boundaries as each route or section module becomes available.
const views = {
  HomeSections, Footer, CasesPage, CaseDetailPage, BlogPage, PostDetailPage,
  FaqPage, AboutPage, ServicesPage, PrivacyPage, TermsPage,
};

export function render(pathname: string, year: number) {
  return renderToString(
    <StaticRouter basename={import.meta.env.BASE_URL} location={pathname}>
      <App year={year} views={views} />
    </StaticRouter>,
  );
}

export function renderNotFound(lang: SiteLang) {
  return renderToStaticMarkup(<NotFoundPage base={import.meta.env.BASE_URL} lang={lang} />);
}
