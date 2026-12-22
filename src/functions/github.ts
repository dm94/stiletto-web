import type { Marker } from "@ctypes/dto/marker";
import { addCachedData, getCachedData } from "./services";
import type { Item, ItemCompleteInfo, TechItem } from "@ctypes/item";
import type { MapJsonInfo } from "@ctypes/dto/maps";
import { toSnakeCase } from "./utils";
import type { Creature, CreatureCompleteInfo } from "@ctypes/creature";
import type { Perk } from "@ctypes/perk";
import type { RarityFactors } from "@ctypes/rarity";

const USER_REPO = "dm94/stiletto-web";
const RESOURCE_CACHE_TIME_CHECK = import.meta.env.PROD ? 86400000 : 1;
const REPO_JSON_URL = "/json";

const GITHUB_API_URL = `https://api.github.com/repos/${USER_REPO}`;

const markdown = import.meta.glob<string>("/wiki/*/*.md", {
  query: "?raw",
  import: "default",
});

const fetchResource = async <T>(
  filePath: string,
  cacheKey?: string,
): Promise<T> => {
  if (cacheKey) {
    const cachedData = getCachedData(cacheKey, RESOURCE_CACHE_TIME_CHECK);
    if (cachedData != null) {
      return cachedData;
    }
  }

  try {
    const response = await fetch(`${REPO_JSON_URL}${filePath}`, {
      method: "GET",
      cache: cacheKey ? "default" : "no-cache",
    });
    if (!response.ok) {
      throw new Error("errors.apiConnection");
    }
    const data = await response.json();
    if (cacheKey) {
      addCachedData(cacheKey, data);
    }
    return data;
  } catch {
    throw new Error("errors.apiConnection");
  }
};

export const getWikiLastUpdate = async (): Promise<string | undefined> => {
  const cacheKey = "wikiLastUpdate";
  const cachedData = getCachedData(cacheKey, RESOURCE_CACHE_TIME_CHECK);

  if (cachedData) {
    return cachedData;
  }

  try {
    const response = await fetch(
      `${GITHUB_API_URL}/commits?path=public&per_page=1`,
    );
    if (!response.ok) {
      return undefined;
    }

    const commits = await response.json();
    if (commits.length > 0) {
      const lastUpdate = commits[0].commit.committer.date;
      addCachedData(cacheKey, lastUpdate);
      return lastUpdate;
    }

    return undefined;
  } catch {
    return undefined;
  }
};

export const getMarkers = (): Promise<Marker[]> =>
  fetchResource<Marker[]>("/markers.min.json", "markers");

let itemsRequest: Promise<Item[]> | undefined;

export const getItems = (): Promise<Item[]> => {
  itemsRequest ??= fetchResource<Item[]>("/items_min.json").catch((error) => {
    itemsRequest = undefined;
    throw error;
  });
  return itemsRequest;
};

export const getMapNames = (): Promise<MapJsonInfo[]> =>
  fetchResource<MapJsonInfo[]>("/maps.min.json", "maps");

export const getTechItems = (): Promise<TechItem[]> =>
  fetchResource<TechItem[]>("/tech_min.json");

export const getItemInfo = (itemName: string): Promise<ItemCompleteInfo> =>
  fetchResource<ItemCompleteInfo>(`/items/${toSnakeCase(itemName)}.json`);

export const getCreatures = (): Promise<Creature[]> =>
  fetchResource<Creature[]>("/creatures_min.json");

export const getPerks = (): Promise<Perk[]> =>
  fetchResource<Perk[]>("/perks_min.json");

export const getRarityFactors = (): Promise<RarityFactors[]> =>
  fetchResource<RarityFactors[]>("/rarities.json");

export const getCreatureInfo = (
  creatureName: string,
): Promise<CreatureCompleteInfo> =>
  fetchResource<CreatureCompleteInfo>(
    `/creatures/${toSnakeCase(creatureName)}.json`,
  );

export const getMDContent = async (
  type: "items" | "creatures",
  name: string,
): Promise<string> => {
  return (await markdown[`/wiki/${type}/${name}.md`]?.()) ?? "";
};
