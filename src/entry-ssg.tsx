import LanguageRouter from "@components/LanguageRouter";
import { type WikiData, WikiDataContext } from "@components/Wiki/WikiData";
import CreatureWiki from "@pages/CreatureWiki";
import ItemWiki from "@pages/ItemWiki";
import Wiki from "@pages/Wiki";
import { createInstance, type Resource } from "i18next";
import { Suspense } from "react";
import { renderToString } from "react-dom/server";
import { Helmet } from "react-helmet";
import { I18nextProvider } from "react-i18next";
import { Route, Routes, StaticRouter } from "react-router";

export async function render(
  url: string,
  lang: string,
  data: WikiData,
  resources: Resource,
  origin: string,
) {
  const i18n = createInstance();
  await i18n.init({
    lng: lang,
    fallbackLng: "en",
    resources,
    ns: ["translation", "items"],
    defaultNS: "translation",
  });
  const location = new URL(url, origin);
  const previous = Object.getOwnPropertyDescriptor(globalThis, "location");
  Object.defineProperty(globalThis, "location", {
    value: location,
    configurable: true,
  });
  try {
    const html = renderToString(
      <I18nextProvider i18n={i18n}>
        <WikiDataContext.Provider value={{ lang, data }}>
          <StaticRouter location={location.pathname}>
            <LanguageRouter>
              <main className="shrink-0">
                <div className="container-fluid pt-4">
                  <Suspense fallback={null}>
                    <Routes>
                      <Route path="wiki" element={<Wiki />} />
                      <Route path="item/:name" element={<ItemWiki />} />
                      <Route path="creature/:name" element={<CreatureWiki />} />
                    </Routes>
                  </Suspense>
                </div>
              </main>
            </LanguageRouter>
          </StaticRouter>
        </WikiDataContext.Provider>
      </I18nextProvider>,
    );
    const helmet = Helmet.renderStatic();
    const head = [helmet.title, helmet.meta, helmet.link, helmet.script].join(
      "",
    );
    if (html.includes("<!--$!-->")) {
      throw new Error(
        `Incomplete static render for ${url}: ${html.slice(0, 600)}`,
      );
    }
    return { html, head };
  } finally {
    if (previous) {
      Object.defineProperty(globalThis, "location", previous);
    } else {
      Reflect.deleteProperty(globalThis, "location");
    }
  }
}
