import { config } from "@config/config";
import { supportedLanguages } from "@config/languages";
import type { Rarity } from "@ctypes/item";
import { decodeWikiSlug, wikiPath, wikiSlug } from "../../wiki-routes.mjs";

export const getDomain = () =>
  globalThis.location.protocol
    .concat("//")
    .concat(globalThis.location.hostname) +
  (globalThis.location.port ? `:${globalThis.location.port}` : "");

export const getItemCodedName = wikiSlug;
export const getItemDecodedName = decodeWikiSlug;

const getValidLangPrefix = (): string => {
  const currentLang = globalThis.location.pathname
    .split("/")
    .filter(Boolean)[0];
  const supportedLangCodes = supportedLanguages.map((lang) => lang.key);
  return supportedLangCodes.includes(currentLang) &&
    currentLang &&
    currentLang !== "en"
    ? `/${currentLang}`
    : "";
};

export const getWikiUrl = () => getValidLangPrefix() + wikiPath("wiki");

export const getItemUrl = (itemName: string, rarity?: Rarity) => {
  const rarityPath = rarity && rarity !== "common" ? `/${rarity}` : "";
  return getValidLangPrefix() + wikiPath("item", itemName) + rarityPath;
};

export const getCreatureUrl = (creatureName: string) =>
  getValidLangPrefix() + wikiPath("creature", creatureName);

export const getItemCraftUrl = (itemName: string) =>
  `${getDomain()}/crafter?craft=${encodeURI(itemName.toLowerCase())}`;

export const getDiscordLoginUrl = () => {
  return `https://discord.com/api/oauth2/authorize?client_id=${
    config.DISCORD_CLIENT_ID
  }&redirect_uri=${getDomain()}/profile&scope=identify%20guilds&response_type=code`;
};

export { toSnakeCase } from "../../wiki-routes.mjs";

export const toCamelCase = (str: string) =>
  str
    .toLowerCase()
    .replaceAll(/\s+/g, "")
    .replaceAll(/[^a-z0-9]/g, "")
    .replaceAll(/_+/g, "")
    .replaceAll(/(^|_)([a-z])/g, (_, __, letter) => letter.toUpperCase());

/**
 * Builds an MCP tool response that carries both a human-readable text block
 * and the schema-valid structured content required when `outputSchema` is set.
 */
export const mcpToolResponse = <T extends object>(
  text: string,
  structuredContent: T,
) => ({
  content: [{ type: "text" as const, text }],
  structuredContent,
});

export const objectToURLSearchParams = (obj: object): URLSearchParams => {
  const keyValuePairs = Object.keys(obj)
    .filter((key) => obj[key as keyof typeof obj] !== undefined)
    .map(
      (key) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(obj[key as keyof typeof obj])}`,
    );

  return new URLSearchParams(keyValuePairs.join("&"));
};
