import type { CreatureCompleteInfo } from "@ctypes/creature";
import type { Item, ItemCompleteInfo } from "@ctypes/item";
import { createContext, useContext } from "react";
import { useLocation } from "react-router";
import { wikiPath } from "../../../wiki-routes.mjs";

export type WikiData = {
  items?: Item[];
  item?: ItemCompleteInfo;
  creature?: CreatureCompleteInfo;
  unresolved?: Record<"item" | "creature", string[]>;
  markdown?: string;
};

export type WikiPayload = { lang: string; data: WikiData };
export const WikiDataContext = createContext<WikiPayload | undefined>(
  undefined,
);

export function useWikiData() {
  const payload = useContext(WikiDataContext);
  const { pathname } = useLocation();
  if (!payload) {
    return undefined;
  }

  const { data, lang } = payload;
  const prefix = lang === "en" ? "" : `/${lang}`;
  const path = pathname.replace(/\/$/, "");
  if (data.item) {
    const base = prefix + wikiPath("item", data.item.name);
    return path === base || path.startsWith(`${base}/`) ? data : undefined;
  }
  const route = data.creature
    ? wikiPath("creature", data.creature.name)
    : wikiPath("wiki");
  return path === prefix + route ? data : undefined;
}

export function useUnresolvedReferences(type: "item" | "creature") {
  const data = useWikiData();
  return data?.unresolved?.[type];
}
