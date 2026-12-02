import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles/main.scss";

const root = document.getElementById("root")!;
const normalize = (path: string) => path.replace(/\/+$/, "") || "/";
const prerendered = root.dataset.prerenderPath === normalize(window.location.pathname);
const year = prerendered ? Number(root.dataset.prerenderYear) : new Date().getFullYear();
const app = (
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App year={year} prerendered={prerendered} />
    </BrowserRouter>
  </StrictMode>
);

if (prerendered) hydrateRoot(root, app);
else createRoot(root).render(app);
