export const wikiSlug = (name) =>
  name
    .toLowerCase()
    .replace(/[~_/:\\%?"<>|*#]/g, (c) => `~${c.charCodeAt(0).toString(16)}`)
    .replaceAll(" ", "_");

export const decodeWikiSlug = (slug) =>
  decodeURI(slug)
    .replaceAll("_", " ")
    .replace(/~(7e|5f|2f|3a|5c|25|3f|22|3c|3e|7c|2a|23)/gi, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16)),
    )
    .toLowerCase()
    .trim();

export const wikiPath = (type, name) =>
  type === "wiki" ? "/wiki" : `/${type}/${encodeURIComponent(wikiSlug(name))}`;

const languages = ["en", "es"];
const localized = (url, lang) => (lang === "en" ? url : `/${lang}${url}`);

export const wikiAlternates = (url) => {
  const base = url.replace(/^\/es\//, "/");
  return [
    { hreflang: "x-default", href: base },
    ...languages.map((hreflang) => ({
      hreflang,
      href: localized(base, hreflang),
    })),
  ];
};

export function wikiRoutes(items, creatures) {
  const routes = new Map();
  const details = new Map();
  function add(type, name) {
    if (typeof name !== "string" || !name.trim() || !toSnakeCase(name)) {
      throw new Error(`Invalid wiki ${type} name: ${JSON.stringify(name)}`);
    }
    const key = `${type}/${toSnakeCase(name)}`;
    const previous = details.get(key);
    if (previous && previous !== name) {
      throw new Error(
        `Conflicting wiki detail key ${key}: ${previous} and ${name}`,
      );
    }
    details.set(key, name);
    const path = wikiPath(type, name);
    for (const lang of languages) {
      const url = localized(path, lang);
      if (routes.has(url) && routes.get(url).name !== name) {
        throw new Error(`Duplicate wiki path: ${url}`);
      }
      routes.set(url, { url, lang, name, type });
    }
  }
  add("wiki", "wiki");
  for (const item of items) {
    add("item", item?.name);
  }
  for (const creature of creatures) {
    add("creature", creature?.name);
  }
  return [...routes.values()];
}

export const toSnakeCase = (str) =>
  str
    .toLowerCase()
    .replaceAll(/\s+/g, "_")
    .replaceAll(/[^a-z0-9_]/g, "")
    .replaceAll(/_+/g, "_");
