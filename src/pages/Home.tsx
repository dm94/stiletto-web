import HeaderMeta from "@components/HeaderMeta";
import LanguageLink from "@components/LanguageLink";
import {
  getCreatures,
  getItems,
  getPerks,
  getTechItems,
} from "@functions/github";
import { getDomain } from "@functions/utils";
import { useLanguagePrefix } from "@hooks/useLanguagePrefix";
import Others from "@pages/Others";
import { useUser } from "@store/userStore";
import type React from "react";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FaArrowRight, FaSearch } from "react-icons/fa";
import { useNavigate } from "react-router";

interface HomeCounts {
  items: number | null;
  creatures: number | null;
  tech: number | null;
  perks: number | null;
}

const INITIAL_COUNTS: HomeCounts = {
  items: null,
  creatures: null,
  tech: null,
  perks: null,
};

const Home: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { getLanguagePrefixedPath } = useLanguagePrefix();
  const { isConnected } = useUser();
  const [searchText, setSearchText] = useState<string>("");
  const [counts, setCounts] = useState<HomeCounts>(INITIAL_COUNTS);
  const domain = getDomain();
  const homeDescription = t(
    "app.metaDescription",
    "Stiletto the page with utilities for the game Last Oasis. Crafting calculator, Resources map, Quality calculator, Clan management and more...",
  );

  const resourceMapsUrl = useMemo(() => {
    return isConnected ? "/maps" : "/map";
  }, [isConnected]);

  useEffect(() => {
    let cancelled = false;

    const loadSmallCounts = async (): Promise<void> => {
      const [creatures, tech, perks] = await Promise.allSettled([
        getCreatures(),
        getTechItems(),
        getPerks(),
      ]);

      if (cancelled) {
        return;
      }

      setCounts((previous) => ({
        ...previous,
        creatures:
          creatures.status === "fulfilled" ? creatures.value.length : null,
        tech: tech.status === "fulfilled" ? tech.value.length : null,
        perks: perks.status === "fulfilled" ? perks.value.length : null,
      }));
    };

    const loadItemCount = async (): Promise<void> => {
      try {
        const items = await getItems();
        if (!cancelled) {
          setCounts((previous) => ({ ...previous, items: items.length }));
        }
      } catch {
        // Counters are decorative data; keep the placeholder on failure.
      }
    };

    void loadSmallCounts();

    const idleWindow = globalThis as typeof globalThis & {
      requestIdleCallback?: (
        callback: () => void,
        options?: { timeout: number },
      ) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    let idleHandle: number | null = null;
    let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

    if (typeof idleWindow.requestIdleCallback === "function") {
      idleHandle = idleWindow.requestIdleCallback(() => void loadItemCount(), {
        timeout: 1500,
      });
    } else {
      timeoutHandle = setTimeout(() => void loadItemCount(), 400);
    }

    return () => {
      cancelled = true;
      if (idleHandle != null) {
        idleWindow.cancelIdleCallback?.(idleHandle);
      }
      if (timeoutHandle != null) {
        clearTimeout(timeoutHandle);
      }
    };
  }, []);

  const formatCount = useCallback(
    (value: number | null): string =>
      value == null ? "—" : new Intl.NumberFormat(i18n.language).format(value),
    [i18n.language],
  );

  const submitSearch = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const query = searchText.trim();
    const target = query ? `/wiki?s=${encodeURIComponent(query)}` : "/wiki";
    navigate(getLanguagePrefixedPath(target));
  };

  const homeStructuredData = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": `${domain}/#website`,
          name: t("seo.home.title"),
          description: homeDescription,
          url: domain,
          inLanguage: i18n.language,
          potentialAction: {
            "@type": "SearchAction",
            target: `${domain}/wiki?s={search_term_string}&type=items`,
            "query-input": "required name=search_term_string",
          },
        },
      ],
    }),
    [domain, homeDescription, i18n.language, t],
  );

  const tasks = [
    {
      to: "/crafter",
      verb: t("home.task.craft"),
      tool: t("crafting.calculator"),
      description: t("crafting.description"),
    },
    {
      to: resourceMapsUrl,
      verb: t("home.task.explore"),
      tool: t("menu.resourceMaps"),
      description: t("resourceMaps.description"),
    },
    {
      to: "/trades",
      verb: t("home.task.trade"),
      tool: t("trades.title"),
      description: t("trades.description"),
    },
  ];

  const moreTools = [
    { to: "/tech", label: t("menu.techTree") },
    { to: "/perks", label: t("menu.perks") },
    { to: "/auctions", label: t("menu.auctionTimers") },
    { to: "/clanlist", label: t("menu.clanList") },
    { to: "/diplomacy", label: t("menu.diplomacy") },
    { to: "/wiki", label: t("menu.wiki") },
  ];

  const stats = [
    {
      key: "items",
      label: t("home.stats.items"),
      value: formatCount(counts.items),
    },
    {
      key: "creatures",
      label: t("home.stats.creatures"),
      value: formatCount(counts.creatures),
    },
    {
      key: "tech",
      label: t("home.stats.tech"),
      value: formatCount(counts.tech),
    },
    {
      key: "perks",
      label: t("home.stats.perks"),
      value: formatCount(counts.perks),
    },
  ];

  return (
    <div className="container mx-auto px-4 pb-8">
      <HeaderMeta
        title={t("seo.home.title")}
        description={homeDescription}
        canonical={domain}
        image="https://raw.githubusercontent.com/dm94/stiletto-web/master/design/crafter.jpg"
        keywords="Last Oasis, crafting calculator, resource maps, clan management, quality calculator, game tools, walkers, Last Oasis companion app, survival game tools, Last Oasis resources, game crafting system, walker customization, Last Oasis utility, survival MMO tools"
        structuredData={homeStructuredData}
      >
        <meta name="theme-color" content="#2e2a26" />
      </HeaderMeta>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-8 xl:gap-12 mb-14">
        <section aria-labelledby="home-hero-title">
          <h1
            id="home-hero-title"
            className="lo-title text-4xl sm:text-5xl xl:text-7xl leading-[1.05] mb-4 text-balance"
          >
            {t("home.hero.title")}
          </h1>
          <p className="text-lg sm:text-xl text-[var(--sand-light)]/85 max-w-[60ch] mb-8">
            {t("home.hero.subtitle")}
          </p>

          <div>
            {tasks.map((task) => (
              <LanguageLink
                key={task.to}
                to={task.to}
                className="group block mb-4 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tribal)]"
                aria-label={task.tool}
              >
                <span className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 bg-[var(--charcoal)] border-2 border-[var(--tribal)] px-4 py-4 sm:px-6 sm:py-5 transition-colors duration-300 group-hover:bg-[var(--sand-dark)] [clip-path:polygon(0_0,100%_0,97%_100%,0_100%)]">
                  <span className="font-okami text-2xl sm:text-4xl leading-none text-[var(--sand)] shrink-0 sm:basis-56">
                    {task.verb}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-[var(--sand-light)]">
                      {task.tool}
                    </span>
                    <span className="block text-sm text-[var(--sand-light)]/75 mt-1 leading-snug">
                      {task.description}
                    </span>
                  </span>
                  <FaArrowRight
                    aria-hidden="true"
                    className="hidden sm:block ml-auto shrink-0 text-[var(--tribal)] transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
                  />
                </span>
              </LanguageLink>
            ))}
          </div>
        </section>

        <aside className="flex flex-col gap-6 xl:pt-20">
          <div className="card">
            <h2 className="card-header text-2xl">{t("home.search.title")}</h2>
            <div className="card-body">
              <form onSubmit={submitSearch} className="flex gap-2">
                <input
                  type="search"
                  value={searchText}
                  onChange={(event) => setSearchText(event.currentTarget.value)}
                  placeholder={t("home.search.placeholder")}
                  aria-label={t("home.search.title")}
                  className="min-w-0 flex-1 border-2 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  aria-label={t("common.search")}
                  className="px-4 py-2 bg-[var(--tribal)] text-[var(--sand-light)] hover:bg-[var(--sand)] [clip-path:polygon(0_0,100%_0,94%_100%,0_100%)]"
                >
                  <FaSearch aria-hidden="true" />
                </button>
              </form>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 mb-0">
                {stats.map((stat) => (
                  <div
                    key={stat.key}
                    className="flex flex-col-reverse text-center sm:text-left"
                  >
                    <dt className="text-xs text-[var(--sand-light)]/70 mt-1">
                      {stat.label}
                    </dt>
                    <dd className="font-okami text-2xl leading-none text-[var(--sand)] mb-0 tabular-nums">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="card">
            <h2 className="card-header text-2xl">{t("home.tools.title")}</h2>
            <div className="card-body grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {moreTools.map((tool) => (
                <LanguageLink
                  key={tool.to}
                  to={tool.to}
                  className="py-1 text-[var(--tribal)] hover:text-[var(--sand)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tribal)]"
                >
                  {tool.label}
                </LanguageLink>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <Others />
    </div>
  );
};

export default memo(Home);
