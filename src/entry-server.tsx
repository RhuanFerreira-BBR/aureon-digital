import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App";
import { NotFoundPage } from "./pages/NotFoundPage";
import type { SiteLang } from "./lib/seo";

export function render(pathname: string, year: number) {
  return renderToString(
    <StaticRouter basename={import.meta.env.BASE_URL} location={pathname}>
      <App year={year} />
    </StaticRouter>,
  );
}

export function renderNotFound(lang: SiteLang) {
  return renderToStaticMarkup(<NotFoundPage base={import.meta.env.BASE_URL} lang={lang} />);
}
