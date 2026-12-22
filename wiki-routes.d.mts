export function wikiSlug(name: string): string;
export function decodeWikiSlug(slug: string): string;
export function wikiPath(type: "item" | "creature", name: string): string;
export function wikiPath(type: "wiki"): string;
export function toSnakeCase(name: string): string;
export function wikiAlternates(
  url: string,
): Array<{ hreflang: string; href: string }>;
