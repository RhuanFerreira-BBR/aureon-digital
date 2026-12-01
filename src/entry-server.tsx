import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App";

export function render(pathname: string, year: number) {
  return renderToString(
    <StaticRouter basename={import.meta.env.BASE_URL} location={pathname}>
      <App year={year} />
    </StaticRouter>,
  );
}
