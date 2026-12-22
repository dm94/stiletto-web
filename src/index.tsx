import "@mcp-b/global";
import LanguageRouter from "@components/LanguageRouter";
import { type WikiData, WikiDataContext } from "@components/Wiki/WikiData";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import CrafterApp from "./CrafterApp";
import { translationsReady } from "./i18n";
import "./styles/style.css";
import "./styles/desert-theme.css";

const root = document.getElementById("root") as HTMLElement;
const payload = document.getElementById("wiki-data")?.textContent;
const params = new URLSearchParams(location.search);
const filtered =
  /\/wiki\/?$/.test(location.pathname) &&
  ["s", "type", "category"].some((key) => params.has(key));

const application = (hydrate: boolean) => (
  <BrowserRouter>
    <LanguageRouter>
      <CrafterApp hydrate={hydrate} />
    </LanguageRouter>
  </BrowserRouter>
);

if (payload && !filtered) {
  const { data } = JSON.parse(payload) as { data: WikiData };
  void translationsReady.then(() => {
    hydrateRoot(
      root,
      <WikiDataContext.Provider value={data}>
        {application(true)}
      </WikiDataContext.Provider>,
    );
  });
} else {
  createRoot(root).render(application(false));
}
