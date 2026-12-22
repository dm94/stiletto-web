import type { CreatureCompleteInfo } from "@ctypes/creature";
import type { Item, ItemCompleteInfo } from "@ctypes/item";
import { createContext, useContext } from "react";

export type WikiData = {
  items?: Item[];
  item?: ItemCompleteInfo;
  creature?: CreatureCompleteInfo;
  markdown?: string;
};

export const WikiDataContext = createContext<WikiData | undefined>(undefined);
export const useWikiData = () => useContext(WikiDataContext);
