import Items from "@components/Crafter/Items";
import SelectedItem from "@components/Crafter/SelectedItem";
import TotalMaterials from "@components/Crafter/TotalMaterials";
import HeaderMeta from "@components/HeaderMeta";
import ModalMessage from "@components/ModalMessage";
import ReportIncidentModal from "@components/ReportIncidentModal";
import type { CraftItem, Item, ItemRecipe } from "@ctypes/item";
import { getItems } from "@functions/github";
import { getRecipe } from "@functions/requests/recipes";
import {
  getDomain,
  getItemDecodedName,
  mcpToolResponse,
} from "@functions/utils";
import { useWebMCP, useWebMCPContext } from "@mcp-b/react-webmcp";
import queryString from "query-string";
import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FaExclamationTriangle, FaList } from "react-icons/fa";
import { useLocation } from "react-router";
import { z } from "zod";

const getIngredientsFromItems = (
  itemsMap: Map<string, Item>,
  itemName: string,
  secondTree: boolean,
): ItemRecipe[] => {
  const selectedItem = itemsMap.get(itemName);
  if (!selectedItem?.crafting) {
    return [];
  }

  return selectedItem.crafting.map(
    (itemRecipe): ItemRecipe => ({
      ...itemRecipe,
      ingredients: itemRecipe.ingredients?.map((ingredient) => ({
        ...ingredient,
        ingredients: secondTree
          ? []
          : getIngredientsFromItems(itemsMap, ingredient.name, true),
      })),
    }),
  );
};

const mapRecipeItemsToSelectedItems = (
  items: Item[],
  recipes: Array<{ name: string; count: number }>,
): CraftItem[] => {
  const nextSelectedItems: CraftItem[] = [];
  const itemsMap = new Map<string, Item>();
  for (const item of items) {
    itemsMap.set(item.name, item);
  }

  for (const recipeItem of recipes) {
    const selectedItem = itemsMap.get(recipeItem.name);
    if (!selectedItem) {
      continue;
    }

    nextSelectedItems.push({
      ...selectedItem,
      name: selectedItem.name,
      category: selectedItem.category ?? "",
      crafting: getIngredientsFromItems(itemsMap, selectedItem.name, false),
      count: recipeItem.count,
    });
  }

  return nextSelectedItems;
};

const Crafter: React.FC = () => {
  const location = useLocation();
  const { t } = useTranslation();
  const [allItems, setAllItems] = useState<Item[]>([]);
  const [selectedItems, setSelectedItems] = useState<CraftItem[]>([]);
  const [searchText, setSearchText] = useState<string>("");
  const [filteredItems, setFilteredItems] = useState<Item[]>([]);
  const [error, setError] = useState<string>("");
  const [isItemsNavVisible, setIsItemsNavVisible] = useState<boolean>(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);

  const loadRecipeSelection = useCallback(
    async (recipeToken: string, craftableItems: Item[]): Promise<void> => {
      try {
        const response = await getRecipe(recipeToken);
        const recipes = response.items ?? [];
        const nextSelectedItems = mapRecipeItemsToSelectedItems(
          craftableItems,
          recipes,
        );
        setSelectedItems(nextSelectedItems);
      } catch {
        setError("errors.apiConnection");
      }
    },
    [],
  );

  useEffect(() => {
    const updateRecipes = async (): Promise<void> => {
      try {
        const itemsData = await getItems();
        if (!itemsData) {
          return;
        }

        const craftableItems = itemsData.filter((it) => it.crafting);
        setAllItems(craftableItems);

        const parsed = queryString.parse(location.search);
        const recipeToken =
          typeof parsed.recipe === "string" ? parsed.recipe : undefined;
        const craftToken =
          typeof parsed.craft === "string" ? parsed.craft : undefined;

        if (recipeToken) {
          await loadRecipeSelection(recipeToken, craftableItems);
          return;
        }

        if (craftToken) {
          const decodedName = getItemDecodedName(craftToken);
          setSearchText(decodedName);
        }
      } catch {
        setError("errors.apiConnection");
      }
    };

    updateRecipes();
  }, [location.search, loadRecipeSelection]);

  const updateSearch = useCallback(
    (searchText: string): void => {
      const filtered = allItems.filter((item) => {
        return searchText.split(" ").every((searchTerm) => {
          return t(item.name).toLowerCase().includes(searchTerm.toLowerCase());
        });
      });
      setFilteredItems(filtered);
    },
    [allItems, t],
  );

  useEffect(() => {
    if (allItems.length > 0 && searchText.length > 0) {
      updateSearch(searchText);
    }
  }, [allItems, searchText, updateSearch]);

  const handleInputChangeSearchItem = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>): void => {
      if (event) {
        const newSearchText = event.currentTarget.value;
        setSearchText(newSearchText);
        if (
          newSearchText.length > 0 &&
          globalThis.matchMedia?.("(max-width: 1023px)").matches
        ) {
          setIsItemsNavVisible(true);
        }
      }
    },
    [],
  );

  // Pre-index items to enable O(1) map lookup during ingredient resolution and node selection
  const allItemsMap = useMemo(() => {
    const map = new Map<string, Item>();
    for (const item of allItems) {
      map.set(item.name, item);
    }
    return map;
  }, [allItems]);

  const removeSelectedItem = useCallback((itemName: string): void => {
    setSelectedItems((prevItems) =>
      prevItems.filter((it) => it.name !== itemName),
    );
  }, []);

  const changeCount = useCallback(
    (itemName: string, count: number): void => {
      if (count <= 0) {
        removeSelectedItem(itemName);
        return;
      }

      setSelectedItems((prevItems) =>
        prevItems.map((item) =>
          item.name === itemName ? { ...item, count } : item,
        ),
      );
    },
    [removeSelectedItem],
  );

  const getIngredients = useCallback(
    (itemName: string, secondTree: boolean): ItemRecipe[] =>
      getIngredientsFromItems(allItemsMap, itemName, secondTree),
    [allItemsMap],
  );

  const handleAdd = useCallback(
    (itemName: string, count = 1, itemsList = allItems): void => {
      const existingItem = selectedItems.find((it) => it.name === itemName);

      if (existingItem) {
        changeCount(itemName, existingItem.count + count);
        return;
      }

      const selectedItem =
        itemsList === allItems
          ? allItemsMap.get(itemName)
          : itemsList.find((it) => it.name === itemName);
      if (selectedItem) {
        setSelectedItems((prevItems) => [
          ...prevItems,
          {
            ...selectedItem,
            name: selectedItem.name,
            category: selectedItem.category ?? "",
            crafting: getIngredients(selectedItem.name, false),
            count,
          },
        ]);
      }
    },
    [allItems, allItemsMap, selectedItems, changeCount, getIngredients],
  );

  const handleAddFromList = useCallback(
    (itemName: string, count = 1): void => {
      handleAdd(itemName, count);
      if (globalThis.matchMedia?.("(max-width: 1023px)").matches) {
        setIsItemsNavVisible(false);
      }
    },
    [handleAdd],
  );

  const showAllItems = useMemo((): React.ReactNode => {
    if (allItems.length === 0) {
      return (
        <div className="p-4 text-sm text-gray-400" role="status">
          {t("common.loading")}
        </div>
      );
    }
    if (searchText.length > 0 && filteredItems.length === 0) {
      return (
        <div className="p-4 text-sm text-gray-400" role="status">
          {t("common.noResults")}
        </div>
      );
    }
    if (searchText.length > 0) {
      return (
        <Items
          key="itemListFiltered"
          items={filteredItems}
          onAdd={handleAddFromList}
        />
      );
    }
    return <Items key="itemList" items={allItems} onAdd={handleAddFromList} />;
  }, [filteredItems, searchText, allItems, handleAddFromList, t]);

  const showSelectedItems = useMemo((): React.ReactNode => {
    return selectedItems.map((item) => (
      <SelectedItem key={item.name} item={item} onChangeCount={changeCount} />
    ));
  }, [selectedItems, changeCount]);

  const toggleItemsNav = useCallback((): void => {
    setIsItemsNavVisible((prev) => !prev);
  }, []);

  const toggleReportModal = useCallback((): void => {
    setIsReportModalOpen((prev) => !prev);
  }, []);

  useWebMCPContext(
    "crafter_context",
    "Current crafter state: selected items with their counts",
    () => ({
      selectedItems: selectedItems.map((item) => ({
        name: item.name,
        displayName: t(item.name, { ns: "items" }),
        count: item.count,
      })),
    }),
  );

  useWebMCP({
    name: "crafter_search",
    description:
      "Search for craftable items by name. Returns matching item names and display names. Use the 'name' field from results with crafter_add_item.",
    inputSchema: z.object({
      query: z.string().describe("Search query to find items by name"),
    }),
    outputSchema: {
      type: "object",
      properties: {
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              displayName: { type: "string" },
            },
            required: ["name", "displayName"],
          },
        },
        total: { type: "number" },
      },
      required: ["items", "total"],
    },
    annotations: {
      title: "Search Craftable Items",
      readOnlyHint: true,
    },
    execute: async ({ query }) => {
      const lowerQuery = query.toLowerCase();
      const filtered = allItems.filter((item) =>
        t(item.name, { ns: "items" }).toLowerCase().includes(lowerQuery),
      );
      return {
        items: filtered.slice(0, 20).map((item) => ({
          name: item.name,
          displayName: t(item.name, { ns: "items" }),
        })),
        total: filtered.length,
      };
    },
    formatOutput: (result) =>
      mcpToolResponse(
        `Found ${result.total} items: ${result.items.map((i) => i.displayName).join(", ")}`,
        result,
      ),
  });

  useWebMCP({
    name: "crafter_add_item",
    description:
      "Add a craftable item to the crafting list. Use crafter_search first to find the exact item name.",
    inputSchema: z.object({
      name: z
        .string()
        .describe("Item name (the 'name' field from crafter_search results)"),
      count: z.number().min(1).default(1).describe("Quantity to add"),
    }),
    outputSchema: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        name: { type: "string" },
        count: { type: "number" },
      },
      required: ["success", "name", "count"],
    },
    annotations: {
      title: "Add Item to Crafter",
      readOnlyHint: false,
      idempotentHint: false,
    },
    execute: async ({ name, count }) => {
      const exists = allItems.some((it) => it.name === name);
      if (!exists) {
        throw new Error(
          `Item "${name}" not found. Use crafter_search to find available items.`,
        );
      }
      handleAdd(name, count);
      return { success: true, name, count };
    },
    formatOutput: (result) =>
      mcpToolResponse(`Added ${result.count}x ${result.name}`, result),
  });

  useWebMCP({
    name: "crafter_remove_item",
    description: "Remove an item from the crafting list by name.",
    inputSchema: z.object({
      name: z.string().describe("The item name to remove"),
    }),
    outputSchema: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        name: { type: "string" },
      },
      required: ["success", "name"],
    },
    annotations: {
      title: "Remove Item from Crafter",
      readOnlyHint: false,
      idempotentHint: true,
    },
    execute: async ({ name }) => {
      removeSelectedItem(name);
      return { success: true, name };
    },
    formatOutput: (result) =>
      mcpToolResponse(`Removed ${result.name} from the crafting list`, result),
  });

  if (error) {
    return (
      <ModalMessage
        message={{
          isError: true,
          text: error,
          redirectPage: "/",
        }}
      />
    );
  }

  return (
    <div className="px-2 pb-8 sm:px-4">
      <HeaderMeta
        title={t("seo.crafter.title")}
        description={t("crafting.description")}
        canonical={`${getDomain()}/crafter`}
        keywords="Last Oasis crafting, crafting calculator, resource requirements, item crafting, material calculator, Last Oasis items, crafting materials, game crafting system, resource planning, crafting recipes, Last Oasis resources"
      />
      <header className="mb-4 lg:mb-6">
        <h1 className="font-okami text-2xl font-medium text-sand sm:text-3xl">
          {t("crafting.title")}
        </h1>
        <p className="mt-1 max-w-prose text-sm text-gray-400">
          {t("crafting.description")}
        </p>
      </header>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
        <aside className="w-full lg:sticky lg:top-4 lg:flex lg:h-[calc(100dvh-2rem)] lg:w-72 lg:flex-col xl:w-80">
          <search className="flex items-center gap-2">
            <input
              className="min-w-0 flex-1 rounded-lg border border-gray-600 bg-gray-800 px-3 py-2.5 text-base text-gray-300 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 lg:py-2 lg:text-sm"
              type="search"
              autoComplete="off"
              enterKeyHint="search"
              placeholder={t("common.search")}
              aria-label={t("common.search")}
              data-testid="crafter-search"
              onChange={handleInputChangeSearchItem}
              value={searchText}
            />
            <button
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-gray-600 bg-gray-800 p-2 text-gray-300 hover:border-tribal hover:bg-gray-700 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-tribal lg:min-h-10 lg:min-w-10"
              type="button"
              onClick={toggleReportModal}
              aria-label={t("crafter.reportBug")}
              title={t("crafter.reportBug")}
            >
              <FaExclamationTriangle className="fa-lg" />
            </button>
            <button
              className="relative inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-gray-600 bg-gray-800 p-2 text-gray-300 hover:border-tribal hover:bg-gray-700 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-tribal lg:hidden"
              type="button"
              onClick={toggleItemsNav}
              aria-controls="items-nav"
              aria-expanded={isItemsNavVisible}
              aria-label={t("menu.items")}
            >
              <FaList className="fa-lg" />
              {selectedItems.length > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-tribal px-1 text-xs font-semibold text-charcoal">
                  {selectedItems.length}
                </span>
              )}
            </button>
          </search>
          <nav
            className={`mt-2 min-h-0 lg:mt-3 lg:block lg:flex-1 ${
              isItemsNavVisible ? "block" : "hidden"
            }`}
            id="items-nav"
            aria-label={t("menu.items")}
          >
            <div className="h-[55vh] overflow-hidden rounded-lg border border-gray-700 bg-gray-900/40 lg:h-full">
              {showAllItems}
            </div>
          </nav>
        </aside>
        <main className="min-w-0 flex-1">
          {selectedItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-600 bg-gray-900/40 px-4 py-10 text-center">
              <p className="font-okami text-xl text-sand">
                {t("crafting.emptyTitle", {
                  defaultValue: "Nothing to craft yet",
                })}
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-400">
                {t("crafting.emptyHint", {
                  defaultValue:
                    "Search for an item and press + to add it to the list.",
                })}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {showSelectedItems}
            </div>
          )}
          <div className="mt-4">
            <TotalMaterials
              key="totalmaterialsid"
              selectedItems={selectedItems}
            />
          </div>
        </main>
      </div>
      {isReportModalOpen && (
        <ReportIncidentModal
          isOpen={isReportModalOpen}
          onClose={toggleReportModal}
        />
      )}
    </div>
  );
};

export default Crafter;
