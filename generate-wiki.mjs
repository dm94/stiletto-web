import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { build } from "vite";
import { wikiRoutes, toSnakeCase } from "./wiki-routes.mjs";

process.env.NODE_ENV = "production";
await build({
  build: {
    ssr: "src/entry-ssg.tsx",
    outDir: "node_modules/.tmp/wiki-ssg",
    copyPublicDir: false,
    rolldownOptions: { output: { entryFileNames: "render.mjs" } },
  },
});
const { render } = await import("./node_modules/.tmp/wiki-ssg/render.mjs");
const read = (file) => readFileSync(file, "utf8");
const json = (file) => JSON.parse(read(`build/${file}.json`));
const items = json("json/items_min");
const creatures = json("json/creatures_min");

const resources = Object.fromEntries(
  ["en", "es"].map((lang) => [
    lang,
    {
      translation: json(`locales/${lang}/translation`),
      items: json(`locales/${lang}/items`),
    },
  ]),
);
const origin = new URL(read("build/sitemap.xml").match(/<loc>(.*?)<\/loc>/)[1])
  .origin;
const template = read("build/index.html")
  .replace(
    /<meta\s+(?:property="og:|name="(?:description|keywords|author|twitter:))[^>]*>/g,
    "",
  )
  .replace(/<title>.*?<\/title>/, "")
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "")
  .replace(/<noscript>.*?<\/noscript>/, "");

const routes = wikiRoutes(items, creatures);
const related = new Map();
for (const item of items) {
  const sources = (item.crafting ?? []).flatMap((recipe) =>
    (recipe.ingredients ?? []).map((ingredient) =>
      ingredient.name.toLowerCase(),
    ),
  );
  const walker = item.name.toLowerCase().split(" upgrade ");
  if (walker.length > 1) sources.push(walker[0]);
  for (const source of new Set(sources)) {
    if (!related.has(source)) related.set(source, []);
    related.get(source).push(item);
  }
}

const catalogs = { item: new Map(), creature: new Map() };
for (const [type, entities] of [
  ["item", items],
  ["creature", creatures],
]) {
  for (const entity of entities) {
    if (!catalogs[type].has(entity.name))
      catalogs[type].set(entity.name, entity);
  }
}
const names = {
  item: new Set(items.map((item) => item.name.toLowerCase())),
  creature: new Set(creatures.map((creature) => creature.name.toLowerCase())),
};

function missing(type, references) {
  return [
    ...new Set(
      references.filter((name) => name && !names[type].has(name.toLowerCase())),
    ),
  ];
}

function pageData({ type, name }) {
  if (type === "wiki") return { items };
  const key = toSnakeCase(name);
  const md = `wiki/${type}s/${key}.md`;
  const entry = {
    ...json(`json/${type}s/${key}`),
    ...catalogs[type].get(name),
  };
  return {
    [type]: entry,
    unresolved: {
      item: missing("item", [
        entry.parent,
        ...(entry.learn ?? []),
        ...(entry.drops ?? []).map((drop) => drop.name),
        ...(entry.crafting ?? []).flatMap((recipe) =>
          (recipe.ingredients ?? []).map((ingredient) => ingredient.name),
        ),
      ]),
      creature: missing("creature", [
        ...(entry.related ?? []),
        ...(entry.droppedBy ?? []).map((drop) => drop.name),
      ]),
    },
    markdown: existsSync(md) ? read(md) : "",
    ...(type === "item" && { items: related.get(name.toLowerCase()) ?? [] }),
  };
}

const outputs = new Set();
let bytes = 0;
for (const route of routes) {
  const { url, lang } = route;
  const dir = path.join("build", decodeURIComponent(url));
  if (outputs.has(dir) || !dir.startsWith("build" + path.sep))
    throw Error(`Invalid output: ${url}`);
  outputs.add(dir);
  const data = pageData(route);
  const { html, head } = await render(url, lang, data, resources, origin);
  const payload = JSON.stringify({ lang, data }).replaceAll("<", "\\u003c");
  const document = template
    .replace('<html lang="en">', `<html lang="${lang}">`)
    .replace("</head>", () => `${head}</head>`)
    .replace(
      'id="root"></div>',
      () =>
        `id="root">${html}</div><script type="application/json" id="wiki-data">${payload}</script>`,
    );
  if (
    !document.includes('id="wiki-data"') ||
    !head.includes(
      'rel="canonical" href="' + (origin + url).replaceAll("'", "&#x27;") + '"',
    ) ||
    !html.includes("<h1") ||
    html.includes("<!--$!-->")
  ) {
    throw Error(`Incomplete render: ${url} ${head.slice(0, 200)}`);
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "index.html"), document);
  bytes += Buffer.byteLength(document);
}
console.log(
  `Rendered ${outputs.size} wiki pages (${(bytes / 1e6).toFixed(1)} MB)`,
);
