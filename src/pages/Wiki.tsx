import { useWikiData } from "@components/Wiki/WikiData";
import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import "../styles/loader-small.css";
import HeaderMeta from "@components/HeaderMeta";
import CategoryFilter from "@components/Wiki/CategoryFilter";
import ContentTypeSelector from "@components/Wiki/ContentTypeSelector";
import Pagination from "@components/Wiki/Pagination";
import SearchBar from "@components/Wiki/SearchBar";
import WikiContent from "@components/Wiki/WikiContent";
import type { Creature } from "@ctypes/creature";
import type { Item } from "@ctypes/item";
import type { Perk } from "@ctypes/perk";
import {
  getCreatures,
  getItems,
  getPerks,
  getWikiLastUpdate,
} from "@functions/github";
import {
  getCreatureUrl,
  getDomain,
  getItemUrl,
  getWikiUrl,
} from "@functions/utils";
import queryString from "query-string";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";

type WikiContentType = "items" | "creatures" | "perks";

const ITEMS_PER_PAGE = 12;

const parseWikiParams = (search: string) => {
  const parsed = queryString.parse(search);

  const type = parsed.type;
  const contentType: WikiContentType =
    type === "items" || type === "creatures" || type === "perks"
      ? type
      : "items";

  const categoryFilter =
    typeof parsed.category === "string" && parsed.category !== ""
      ? parsed.category
      : "All";

  const searchText = typeof parsed.s === "string" ? parsed.s : "";

  return { contentType, categoryFilter, searchText };
};

const Wiki = () => {
  const data = useWikiData();
  const initialItems = data?.item ? undefined : data?.items;
  const location = useLocation();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const domain = getDomain();
  const wikiCanonical = `${domain}${getWikiUrl()}`;
  const wikiDescription = t("seo.wiki.description");
  const {
    contentType,
    categoryFilter,
    searchText: appliedSearch,
  } = useMemo(() => parseWikiParams(location.search), [location.search]);
  const [wikiLastUpdate, setWikiLastUpdate] = useState<string>();

  // Items state
  const [items, setItems] = useState<Item[]>(initialItems ?? []);

  // Creatures state
  const [creatures, setCreatures] = useState<Creature[]>([]);

  // Perks state
  const [perks, setPerks] = useState<Perk[]>([]);

  // Common state
  const [searchText, setSearchText] = useState<string>(appliedSearch);
  const [isLoading, setIsLoading] = useState<boolean>(!initialItems);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Keep the search input in sync with history navigation
  useEffect(() => {
    setSearchText(appliedSearch);
  }, [appliedSearch]);

  // Reset pagination when the active filters change
  const filterKey = `${contentType}|${categoryFilter}|${appliedSearch}`;
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  useEffect(() => {
    if (lastFilterKey !== filterKey) {
      setLastFilterKey(filterKey);
      setCurrentPage(1);
    }
  }, [filterKey, lastFilterKey]);

  // Extract categories from data items
  const extractCategories = useCallback(
    <T extends { category?: string }>(data: T[]): string[] => {
      const allCategories: string[] = [];

      for (const item of data) {
        if (item.category && !allCategories.includes(item.category)) {
          allCategories.push(item.category);
        }
      }

      return allCategories.sort((a, b) => a.localeCompare(b, "en"));
    },
    [],
  );

  const categories = useMemo(() => {
    if (contentType === "items") {
      return extractCategories(items);
    }
    if (contentType === "creatures") {
      return extractCategories(creatures);
    }
    return [];
  }, [contentType, items, creatures, extractCategories]);

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      setIsLoading(true);
      try {
        if (contentType === "items") {
          const fetchedItems = await getItems();
          if (!cancelled && fetchedItems != null) {
            setItems(fetchedItems);
          }
        } else if (contentType === "creatures") {
          const fetchedCreatures = await getCreatures();
          if (!cancelled && fetchedCreatures != null) {
            setCreatures(fetchedCreatures);
          }
        } else if (contentType === "perks") {
          const fetchedPerks = await getPerks();
          if (!cancelled && fetchedPerks != null) {
            setPerks(fetchedPerks);
          }
        }
      } catch (error) {
        console.error(`Error fetching ${contentType}:`, error);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    const fetchWikiUpdate = async () => {
      const lastUpdate = await getWikiLastUpdate();
      if (!cancelled) {
        setWikiLastUpdate(lastUpdate);
      }
    };

    if (contentType !== "items" || !initialItems) {
      void loadData();
    } else {
      setIsLoading(false);
    }
    fetchWikiUpdate();

    return () => {
      cancelled = true;
    };
  }, [contentType, initialItems]);

  const filteredItems = useMemo(() => {
    if (contentType !== "items") {
      return [];
    }
    let filtered = items;

    if (categoryFilter !== "All") {
      filtered = filtered.filter((item) => item.category === categoryFilter);
    }

    const search = appliedSearch.trim().toLowerCase();
    if (search) {
      const searchTerms = search.split(" ").filter(Boolean);
      filtered = filtered.filter((it) => {
        const itemName = t(it.name).toLowerCase();
        return searchTerms.every((term) => itemName.includes(term));
      });
    }

    return filtered;
  }, [contentType, items, categoryFilter, appliedSearch, t]);

  const filteredCreatures = useMemo(() => {
    if (contentType !== "creatures") {
      return [];
    }
    let filtered = creatures;

    if (categoryFilter !== "All") {
      filtered = filtered.filter(
        (creature) => creature.category === categoryFilter,
      );
    }

    const search = appliedSearch.trim().toLowerCase();
    if (search) {
      const searchTerms = search.split(" ").filter(Boolean);
      filtered = filtered.filter((cr) => {
        const creatureName = t(cr.name, { ns: "creatures" }).toLowerCase();
        return searchTerms.every((term) => creatureName.includes(term));
      });
    }

    return filtered;
  }, [contentType, creatures, categoryFilter, appliedSearch, t]);

  const filteredPerks = useMemo(() => {
    if (contentType !== "perks") {
      return [];
    }
    let filtered = perks;

    const search = appliedSearch.trim().toLowerCase();
    if (search) {
      const searchTerms = search.split(" ").filter(Boolean);
      filtered = filtered.filter((perk) => {
        const perkName = perk.name.toLowerCase();
        const perkDescription = perk.description.toLowerCase();
        return searchTerms.every(
          (term) => perkName.includes(term) || perkDescription.includes(term),
        );
      });
    }

    return filtered;
  }, [contentType, perks, appliedSearch]);

  const displayedItems = useMemo(
    () => filteredItems.slice(0, currentPage * ITEMS_PER_PAGE),
    [filteredItems, currentPage],
  );
  const displayedCreatures = useMemo(
    () => filteredCreatures.slice(0, currentPage * ITEMS_PER_PAGE),
    [filteredCreatures, currentPage],
  );
  const displayedPerks = useMemo(
    () => filteredPerks.slice(0, currentPage * ITEMS_PER_PAGE),
    [filteredPerks, currentPage],
  );
  const hasMore =
    (contentType === "items" && displayedItems.length < filteredItems.length) ||
    (contentType === "creatures" &&
      displayedCreatures.length < filteredCreatures.length) ||
    (contentType === "perks" && displayedPerks.length < filteredPerks.length);

  const handleLoadMore = useCallback(() => {
    setCurrentPage((page) => page + 1);
  }, []);

  const handleSearchTextChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearchText(e.currentTarget.value);
    },
    [],
  );

  // Helper function to build URL parameters
  const buildSearchParams = useCallback(
    (
      search: string,
      category: string,
      type: "items" | "creatures" | "perks",
    ) => {
      const searchParams = new URLSearchParams();

      // Add search parameter if it exists
      if (search.trim()) {
        searchParams.set("s", search);
      }

      // Always add content type
      searchParams.set("type", type);

      // Add category only if it's not "All" and type is not "perks" (perks don't have categories)
      if (category !== "All" && type !== "perks") {
        searchParams.set("category", category);
      }

      return searchParams;
    },
    [],
  );

  const handleCategoryChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const newCategory = e.target.value;

      const searchParams = buildSearchParams(
        searchText,
        newCategory,
        contentType,
      );
      navigate(`${getWikiUrl()}?${searchParams.toString()}`);
    },
    [searchText, navigate, contentType, buildSearchParams],
  );

  const handleKeyPress = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        const searchParams = buildSearchParams(
          searchText,
          categoryFilter,
          contentType,
        );
        navigate(`${getWikiUrl()}?${searchParams.toString()}`);
      }
    },
    [searchText, categoryFilter, navigate, contentType, buildSearchParams],
  );

  const handleSearchClick = useCallback(() => {
    const searchParams = buildSearchParams(
      searchText,
      categoryFilter,
      contentType,
    );
    navigate(`${getWikiUrl()}?${searchParams.toString()}`);
  }, [searchText, categoryFilter, navigate, contentType, buildSearchParams]);

  const handleContentTypeChange = useCallback(
    (type: "items" | "creatures" | "perks") => {
      const searchParams = buildSearchParams("", "All", type);
      navigate(`${getWikiUrl()}?${searchParams.toString()}`);
    },
    [navigate, buildSearchParams],
  );

  const wikiStructuredData = useMemo(() => {
    const listElements: Array<Record<string, unknown>> = [];
    const maxEntities = 12;

    if (contentType === "items") {
      for (const currentItem of displayedItems.slice(0, maxEntities)) {
        listElements.push({
          "@type": "ListItem",
          item: {
            "@type": "DefinedTerm",
            name: currentItem.name,
            url: `${domain}${getItemUrl(currentItem.name)}`,
          },
        });
      }
    } else if (contentType === "creatures") {
      for (const currentCreature of displayedCreatures.slice(0, maxEntities)) {
        listElements.push({
          "@type": "ListItem",
          item: {
            "@type": "Thing",
            name: currentCreature.name,
            url: `${domain}${getCreatureUrl(currentCreature.name)}`,
          },
        });
      }
    } else {
      for (const currentPerk of displayedPerks.slice(0, maxEntities)) {
        listElements.push({
          "@type": "ListItem",
          item: {
            "@type": "DefinedTerm",
            name: currentPerk.name,
          },
        });
      }
    }

    return {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: t("seo.wiki.title"),
      description: wikiDescription,
      url: wikiCanonical,
      inLanguage: i18n.language,
      isPartOf: {
        "@type": "WebSite",
        "@id": `${domain}/#website`,
        url: domain,
      },
      mainEntity: {
        "@type": "ItemList",
        itemListOrder: "https://schema.org/ItemListUnordered",
        numberOfItems: listElements.length,
        itemListElement: listElements,
      },
      about: [
        {
          "@type": "Thing",
          name: "Items",
        },
        {
          "@type": "Thing",
          name: "Creatures",
        },
        {
          "@type": "Thing",
          name: "Perks",
        },
      ],
    };
  }, [
    contentType,
    displayedCreatures,
    displayedItems,
    displayedPerks,
    domain,
    i18n.language,
    t,
    wikiCanonical,
    wikiDescription,
  ]);

  return (
    <div className="container mx-auto px-4 py-8">
      <HeaderMeta
        locale={i18n.language}
        title={t("seo.wiki.title")}
        description={wikiDescription}
        canonical={wikiCanonical}
        image="https://raw.githubusercontent.com/dm94/stiletto-web/master/design/wiki.jpg"
        keywords="Last Oasis, wiki, items, creatures, resources, crafting, game, guide, guide"
        structuredData={wikiStructuredData}
      />
      <div className="w-full mb-8">
        <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden shadow-lg">
          <div className="p-3 md:p-6 text-center">
            <h1 className="text-2xl font-bold text-white mb-4">
              {t("menu.wiki")}
            </h1>

            {wikiLastUpdate && (
              <p className="text-sm text-gray-400 mb-4">
                {t("wiki.lastUpdate")}:{" "}
                {new Date(wikiLastUpdate).toLocaleDateString()}
              </p>
            )}

            {/* Content Type Selector */}
            <ContentTypeSelector
              selectedType={contentType}
              onTypeChange={handleContentTypeChange}
            />

            {/* Search Bar */}
            <SearchBar
              searchText={searchText}
              onSearchTextChange={handleSearchTextChange}
              onKeyPress={handleKeyPress}
              onSearchClick={handleSearchClick}
            />
          </div>

          {/* Category Filter */}
          {categories.length > 0 && (
            <CategoryFilter
              categories={categories}
              categoryFilter={categoryFilter}
              onCategoryChange={handleCategoryChange}
            />
          )}
        </div>
      </div>
      <div className="w-full">
        {/* Wiki Content */}
        <WikiContent
          contentType={contentType}
          isLoading={isLoading}
          displayedItems={displayedItems}
          displayedCreatures={displayedCreatures}
          displayedPerks={displayedPerks}
        />

        {/* Pagination */}
        <Pagination
          contentType={contentType}
          isLoading={isLoading}
          hasMore={hasMore}
          displayedItems={displayedItems}
          displayedCreatures={displayedCreatures}
          displayedPerks={displayedPerks}
          filteredItems={filteredItems}
          filteredCreatures={filteredCreatures}
          filteredPerks={filteredPerks}
          onLoadMore={handleLoadMore}
        />
      </div>
    </div>
  );
};

export default Wiki;
