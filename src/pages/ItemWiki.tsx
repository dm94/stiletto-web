import CraftingTime from "@components/CraftingTime";
import HeaderMeta, { OpenGraphType } from "@components/HeaderMeta";
import Icon from "@components/Icon";
import Ingredients from "@components/Ingredients";
import LoadingScreen from "@components/LoadingScreen";
import ReportIncidentModal from "@components/ReportIncidentModal";
import Station from "@components/Station";
import CanBeUsedInfo from "@components/Wiki/CanBeUsedInfo";
import Comments from "@components/Wiki/Comments";
import CreatureDropsInfo from "@components/Wiki/CreatureDropsInfo";
import DropsInfo from "@components/Wiki/DropsInfo";
import ExtraInfo from "@components/Wiki/ExtraInfo";
import GenericInfo from "@components/Wiki/GenericInfo";
import ModuleInfo from "@components/Wiki/ModuleInfo";
import RigSlotsInfo from "@components/Wiki/RigSlotsInfo";
import SchematicDropInfo from "@components/Wiki/SchematicDropInfo";
import SchematicItems from "@components/Wiki/SchematicItems";
import ToolInfo from "@components/Wiki/ToolInfo";
import WalkerUpgrades from "@components/Wiki/WalkerUpgrades";
import { useWikiData } from "@components/Wiki/WikiData";
import WikiDescription from "@components/Wiki/WikiDescription";
import { type Item, type ItemCompleteInfo, Rarity } from "@ctypes/item";
import { getItemInfo, getItems } from "@functions/github";
import { calcRarityUpgradePrice, calcRarityValue } from "@functions/rarityCalc";
import {
  getCreatureUrl,
  getDomain,
  getItemCraftUrl,
  getItemDecodedName,
  getItemUrl,
  getWikiUrl,
} from "@functions/utils";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FaExclamationTriangle, FaTools } from "react-icons/fa";
import { Navigate, useNavigate, useParams } from "react-router";

const ItemWiki = () => <Detail key={useParams().name} />;

const Detail = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { name, rarity: rarityParam } = useParams();
  const data = useWikiData();
  const initial =
    data?.item?.name.toLowerCase() === getItemDecodedName(name ?? "")
      ? data.item
      : undefined;
  const [item, setItem] = useState<Item | undefined>(initial);
  const [itemInfo, setItemInfo] = useState<ItemCompleteInfo | undefined>(
    initial,
  );
  const [isLoaded, setIsLoaded] = useState<boolean>(!!initial);
  const [allItems, setAllItems] = useState<Item[]>(
    initial ? (data?.items ?? []) : [],
  );
  const [textColor, setTextColor] = useState<string>("text-gray-400");
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);

  const rarity = Object.values(Rarity).includes(rarityParam as Rarity)
    ? (rarityParam as Rarity)
    : Rarity.Common;

  useEffect(() => {
    if (initial) {
      return;
    }
    const loadData = async () => {
      try {
        let itemName = name;
        if (itemName) {
          itemName = getItemDecodedName(itemName);
        }

        const items = await getItems();
        if (items) {
          const foundItem = items.find(
            (it) => it.name.toLowerCase() === itemName,
          );
          setItem(foundItem);
          setAllItems(items);

          try {
            const itemInfo = await getItemInfo(
              foundItem?.name ?? itemName ?? "",
            );
            setItemInfo({
              ...itemInfo,
              ...foundItem,
            });
          } catch {
            setItemInfo(undefined);
          }
        }
      } catch {
        setItem(undefined);
        setItemInfo(undefined);
      } finally {
        setIsLoaded(true);
      }
    };

    void loadData();
  }, [name, initial]);

  const showIngredient = useCallback((ingre: Item) => {
    if (!ingre?.crafting) {
      return;
    }

    return ingre?.crafting?.map((recipe) => {
      const ingredientKey =
        recipe.ingredients
          ?.map((ingredient) => `${ingredient.name}-${ingredient.count}`)
          .join("|") ?? "no-ingredients";
      const recipeKey = [
        ingre.name,
        recipe.station ?? "no-station",
        recipe.time ?? "no-time",
        recipe.output ?? "no-output",
        ingredientKey,
      ].join("-");
      return (
        <div
          className={
            ingre?.crafting && ingre?.crafting?.length > 1
              ? "w-full border-l-4 border-green-500 p-4 bg-gray-900 rounded-lg lg:w-1/2 flex gap-2 flex-col"
              : "w-full flex flex-col gap-2"
          }
          key={recipeKey}
        >
          <Ingredients crafting={recipe} value={1} />
          {recipe.station && <Station name={recipe.station} />}
          {recipe.time && <CraftingTime time={recipe.time} />}
        </div>
      );
    });
  }, []);

  const showDescription = useMemo(
    () =>
      itemInfo?.description && (
        <div className="w-full md:w-1/2 px-4">
          <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden mb-4">
            <div className="p-4 bg-gray-900 border-b border-gray-700 text-neutral-300">
              {t("common.description")}
            </div>
            <div className="p-4 text-neutral-400">{itemInfo.description}</div>
          </div>
        </div>
      ),
    [itemInfo?.description, t],
  );

  useEffect(() => {
    switch (rarity) {
      case Rarity.Common:
        setTextColor("text-gray-400");
        break;
      case Rarity.Uncommon:
        setTextColor("text-green-400");
        break;
      case Rarity.Rare:
        setTextColor("text-blue-500");
        break;
      case Rarity.Epic:
        setTextColor("text-red-400");
        break;
      case Rarity.Legendary:
        setTextColor("text-yellow-400");
        break;
      default:
        setTextColor("text-gray-400");
    }
  }, [rarity]);

  const updateRarity = useCallback(
    (value: Rarity) => {
      if (name) {
        navigate(getItemUrl(getItemDecodedName(name), value));
      }
    },
    [name, navigate],
  );

  const getRarityClass = useCallback(
    (value: Rarity) => {
      let outlineColor = "";
      let hoverColor = "";
      let focusColor = "";
      let textColor = "";

      switch (value) {
        case Rarity.Legendary:
          outlineColor = "border-yellow-500";
          hoverColor = "hover:bg-yellow-500";
          textColor = "text-yellow-500";
          focusColor = "focus:ring-yellow-500";
          break;
        case Rarity.Epic:
          outlineColor = "border-red-500";
          hoverColor = "hover:bg-red-500";
          textColor = "text-red-500";
          focusColor = "focus:ring-red-500";
          break;
        case Rarity.Rare:
          outlineColor = "border-blue-500";
          hoverColor = "hover:bg-blue-500";
          textColor = "text-blue-500";
          focusColor = "focus:ring-blue-500";
          break;
        case Rarity.Uncommon:
          outlineColor = "border-green-500";
          hoverColor = "hover:bg-green-500";
          textColor = "text-green-500";
          focusColor = "focus:ring-green-500";
          break;
        default:
          outlineColor = "border-gray-500";
          hoverColor = "hover:bg-gray-500";
          textColor = "text-gray-500";
          focusColor = "focus:ring-gray-500";
      }

      return `px-4 py-2 border rounded-lg hover:text-gray-300 ${textColor} ${outlineColor} ${hoverColor} focus:outline-none focus:ring-2 ${focusColor} ${
        rarity === value ? "bg-opacity-20" : ""
      }`;
    },
    [rarity],
  );

  const loadingItemPart = () => (
    <div className="w-full md:w-1/2">
      <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden mb-4">
        <LoadingScreen />
      </div>
    </div>
  );
  const itemName =
    item?.name ?? itemInfo?.name ?? getItemDecodedName(name ?? "");
  const domain = getDomain();
  const canonical = `${domain}${getItemUrl(itemName, rarity)}`;
  const itemDescription = t("seo.itemWiki.description", {
    name: itemName,
    defaultValue: `Crafting, stats and usages for ${itemName} in Last Oasis.`,
  });
  const category = itemInfo?.category ?? item?.category;
  const parentUrl = itemInfo?.parent && getItemUrl(itemInfo.parent);
  const craftUrl = getItemCraftUrl(name ?? itemName);

  const itemStructuredData = useMemo(() => {
    const additionalProperty: Array<Record<string, unknown>> = [];
    const mentions: Array<Record<string, unknown>> = [];

    if (category) {
      additionalProperty.push({
        "@type": "PropertyValue",
        name: "category",
        value: category,
      });
    }

    if (itemInfo?.trade_price !== undefined) {
      additionalProperty.push({
        "@type": "PropertyValue",
        name: "tradePrice",
        value: itemInfo.trade_price,
      });
    }

    if (itemInfo?.stackSize !== undefined) {
      additionalProperty.push({
        "@type": "PropertyValue",
        name: "stackSize",
        value: itemInfo.stackSize,
      });
    }

    if (itemInfo?.weight !== undefined) {
      additionalProperty.push({
        "@type": "PropertyValue",
        name: "weight",
        value: itemInfo.weight,
      });
    }

    if (itemInfo?.experiencieReward !== undefined) {
      additionalProperty.push({
        "@type": "PropertyValue",
        name: "experienceReward",
        value: itemInfo.experiencieReward,
      });
    }

    if (itemInfo?.durability !== undefined) {
      additionalProperty.push({
        "@type": "PropertyValue",
        name: "durability",
        value: itemInfo.durability,
      });
    }

    if (itemInfo?.structureInfo?.hp !== undefined) {
      additionalProperty.push({
        "@type": "PropertyValue",
        name: "hp",
        value: itemInfo.structureInfo.hp,
      });
    }

    if (itemInfo?.structureInfo?.type) {
      additionalProperty.push({
        "@type": "PropertyValue",
        name: "structureType",
        value: itemInfo.structureInfo.type,
      });
    }

    for (const itemDrop of itemInfo?.drops ?? []) {
      mentions.push({
        "@type": "Thing",
        name: itemDrop.name,
        url: `${domain}${getItemUrl(itemDrop.name)}`,
      });
    }

    for (const droppedBy of itemInfo?.droppedBy ?? []) {
      mentions.push({
        "@type": "Thing",
        name: droppedBy.name,
        url: `${domain}${getCreatureUrl(droppedBy.name)}`,
      });
    }

    for (const relatedLearn of itemInfo?.learn ?? []) {
      mentions.push({
        "@type": "Thing",
        name: relatedLearn,
        url: `${domain}${getItemUrl(relatedLearn)}`,
      });
    }

    const data: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "DefinedTerm",
      name: itemName,
      description: itemDescription,
      url: canonical,
      inLanguage: i18n.language,
      inDefinedTermSet: `${domain}${getWikiUrl()}`,
    };

    if (additionalProperty.length > 0) {
      data.additionalProperty = additionalProperty;
    }

    if (itemInfo?.parent) {
      data.isPartOf = {
        "@type": "DefinedTerm",
        name: itemInfo.parent,
        url: `${domain}${getItemUrl(itemInfo.parent)}`,
      };
    }

    if (mentions.length > 0) {
      data.mentions = mentions;
    }

    return data;
  }, [
    canonical,
    category,
    domain,
    i18n.language,
    itemDescription,
    itemInfo,
    itemName,
  ]);

  if (!isLoaded) {
    return <LoadingScreen />;
  }

  if (!item) {
    return <Navigate to={getWikiUrl()} />;
  }

  return (
    <div
      className="container mx-auto px-4"
      data-testid="wiki-item"
      data-name={itemName}
    >
      <HeaderMeta
        locale={i18n.language}
        title={t("seo.itemWiki.title", {
          name: itemName,
          defaultValue: `${itemName} Item Wiki - Stiletto for Last Oasis`,
        })}
        description={itemDescription}
        canonical={canonical}
        ogType={OpenGraphType.Article}
        structuredData={itemStructuredData}
      />
      <div className="flex items-center flex-wrap justify-center mb-8 mt-4">
        <h1 className="text-4xl font-bold text-gray-200 text-center">
          {itemName}
        </h1>
        <button
          type="button"
          onClick={() => setIsReportModalOpen(true)}
          className="ml-4 p-2 text-yellow-500 hover:text-yellow-400 hover:bg-gray-800 rounded-full transition-colors"
          title={t("report.incident")}
          aria-label={t("report.incident")}
        >
          <FaExclamationTriangle size={20} />
        </button>
      </div>

      <ReportIncidentModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
      />

      <div className="flex flex-wrap -mx-4">
        <div className="w-full md:w-1/2 px-4">
          <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden mb-4">
            <div className="p-4 bg-gray-900 border-b border-gray-700">
              <div className="flex items-center text-neutral-300">
                <Icon key={itemName} name={itemName} width={35} />
                <span className="ml-2">{t(itemName, { ns: "items" })}</span>
              </div>
            </div>
            <div className="p-4">
              <ul className="space-y-2">
                {itemInfo?.cost && (
                  <li className="flex justify-between items-center p-3 border-b border-gray-700 last:border-b-0">
                    <div className="text-gray-300">
                      {t("crafting.costToLearn")}
                    </div>
                    <div className="text-gray-400">
                      {`${itemInfo?.cost?.count ?? ""} ${
                        itemInfo?.cost?.name ? t(itemInfo?.cost?.name) : ""
                      }`}
                    </div>
                  </li>
                )}
                {category && (
                  <li className="flex justify-between items-center p-3 border-b border-gray-700 last:border-b-0">
                    <div className="text-gray-300">{t("common.category")}</div>
                    <div className="text-gray-400">
                      {t(category, { ns: "items" })}
                    </div>
                  </li>
                )}
                {itemInfo?.parent && (
                  <li className="flex justify-between items-center p-3 border-b border-gray-700 last:border-b-0">
                    <div className="text-gray-300">{t("common.parent")}</div>
                    <div className="text-gray-400">
                      <a href={parentUrl} className="hover:text-blue-400">
                        {t(itemInfo.parent, { ns: "items" })}
                      </a>
                    </div>
                  </li>
                )}
                {itemInfo?.trade_price && (
                  <li className="flex justify-between items-center p-3 border-b border-gray-700 last:border-b-0">
                    <div className="text-gray-300">{t("wiki.tradePrice")}</div>
                    <div className="text-gray-400">
                      {itemInfo.trade_price} flots
                    </div>
                  </li>
                )}
                {itemInfo?.stackSize && (
                  <li className="flex justify-between items-center p-3 border-b border-gray-700 last:border-b-0">
                    <div className="text-gray-300">
                      {t("wiki.characterStack")}
                    </div>
                    <div className="text-gray-400">{itemInfo.stackSize}</div>
                  </li>
                )}
                {itemInfo?.weight && (
                  <li className="flex justify-between items-center p-3 border-b border-gray-700 last:border-b-0">
                    <div className="text-gray-300">{t("wiki.weight")}</div>
                    <div className={textColor}>
                      {calcRarityValue(
                        rarity,
                        "weight",
                        itemInfo.category,
                        itemInfo.weight,
                      )}
                    </div>
                  </li>
                )}
                {itemInfo?.experiencieReward && (
                  <li className="flex justify-between items-center p-3 border-b border-gray-700 last:border-b-0">
                    <div className="text-gray-300">
                      {t("wiki.experiencieReward")}
                    </div>
                    <div className={textColor}>
                      {calcRarityValue(
                        rarity,
                        "experiencieReward",
                        itemInfo.category,
                        itemInfo.experiencieReward,
                      )}
                    </div>
                  </li>
                )}
                {itemInfo?.durability && (
                  <li className="flex justify-between items-center p-3 border-b border-gray-700 last:border-b-0">
                    <div className="text-gray-300">{t("wiki.durability")}</div>
                    <div className={textColor}>
                      {calcRarityValue(
                        rarity,
                        "durability",
                        itemInfo.category,
                        itemInfo.durability,
                      )}
                    </div>
                  </li>
                )}
                {itemInfo?.qualityUpgradePrice && (
                  <li className="flex justify-between items-center p-3 border-b border-gray-700 last:border-b-0">
                    <div className="text-gray-300">
                      {t("wiki.qualityUpgradePrice")}
                    </div>
                    <div className={textColor}>
                      {calcRarityUpgradePrice(
                        rarity,
                        itemInfo.qualityUpgradePrice,
                      )}
                    </div>
                  </li>
                )}
                {itemInfo?.whereToFarm && (
                  <li className="flex justify-between items-center p-3 border-b border-gray-700 last:border-b-0">
                    <div className="text-gray-300">{t("wiki.whereToFarm")}</div>
                    <div className="text-gray-400">{itemInfo.whereToFarm}</div>
                  </li>
                )}
                {itemInfo?.rigSlots && (
                  <RigSlotsInfo rigSlots={itemInfo.rigSlots} />
                )}
              </ul>
            </div>
            <div className="p-4 bg-gray-900 border-t border-gray-700 text-center">
              <div className="mb-2 text-gray-300">
                {t("common.selectRarity")}
              </div>
              <fieldset
                className="inline-flex flex-wrap gap-2 rounded-lg shadow-sm"
                aria-label={t("common.raritySelection")}
              >
                <legend className="sr-only">
                  {t("common.raritySelection")}
                </legend>
                {[
                  Rarity.Common,
                  Rarity.Uncommon,
                  Rarity.Rare,
                  Rarity.Epic,
                  Rarity.Legendary,
                ].map((rar: Rarity) => (
                  <button
                    key={rar}
                    type="button"
                    data-testid={`rarity-button-${rar}`}
                    aria-pressed={rarity === rar}
                    className={`${getRarityClass(
                      rar,
                    )} flex capitalize items-center justify-center px-3 py-2 w-[100px] h-[40px] font-medium text-sm focus:z-10 ${
                      rarity === rar ? "ring-2 ring-opacity-50" : ""
                    }`}
                    onClick={() => updateRarity(rar)}
                  >
                    {rar === rarity ? <span className="w-4 mr-1">✓</span> : ""}

                    {t(rar)}
                  </button>
                ))}
              </fieldset>
            </div>
          </div>
        </div>
        {item.crafting && (
          <div className="w-full lg:w-1/2 px-4">
            <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden mb-4">
              <div className="p-4 bg-gray-900 border-b border-gray-700 flex justify-between items-center">
                <span className="text-neutral-300">{t("crafting.recipe")}</span>
                <a
                  href={craftUrl}
                  className="text-gray-400 hover:text-gray-300"
                >
                  <FaTools />
                </a>
              </div>
              <div className="p-4 flex flex-wrap">{showIngredient(item)}</div>
            </div>
          </div>
        )}
        <Suspense fallback={loadingItemPart()}>
          <SchematicItems key="schematicItems" item={item} />
        </Suspense>
        {showDescription}
        {itemInfo?.structureInfo && (
          <GenericInfo
            key="structureInfo"
            name="wiki.structureInfo"
            dataInfo={itemInfo.structureInfo}
            rarity={rarity}
            textColor={textColor}
            category={itemInfo.category}
          />
        )}
        {itemInfo?.projectileDamage && (
          <GenericInfo
            key="proyectileInfo"
            name="wiki.projectileInfo"
            dataInfo={itemInfo.projectileDamage}
            rarity={rarity}
            textColor={textColor}
            category={itemInfo.category}
          />
        )}
        {itemInfo?.weaponInfo && (
          <GenericInfo
            key="weaponinfo"
            name="wiki.weaponInfo"
            dataInfo={itemInfo.weaponInfo}
            rarity={rarity}
            textColor={textColor}
            category={itemInfo.category}
          />
        )}
        {itemInfo?.armorInfo && (
          <GenericInfo
            key="armorinfo"
            name="wiki.armorInfo"
            dataInfo={itemInfo.armorInfo}
            rarity={rarity}
            textColor={textColor}
            category={itemInfo.category}
          />
        )}
        {itemInfo?.upgradeInfo && (
          <GenericInfo
            key="upgradeInfo"
            name="wiki.upgradeInfo"
            dataInfo={itemInfo.upgradeInfo}
            rarity={rarity}
            textColor={textColor}
            category={itemInfo.category}
          />
        )}
        {itemInfo?.toolInfo && (
          <ToolInfo
            key="toolinfo"
            toolInfo={itemInfo.toolInfo}
            rarity={rarity}
            textColor={textColor}
          />
        )}
        {itemInfo?.walkerInfo && (
          <GenericInfo
            key="walkerInfo"
            name="wiki.walkerInfo"
            dataInfo={itemInfo.walkerInfo}
            rarity={rarity}
            textColor={textColor}
            category={itemInfo.category}
          />
        )}
        <WalkerUpgrades
          itemName={itemName}
          category={category}
          allItems={allItems}
          textColor={textColor}
        />
        {itemInfo?.moduleInfo && (
          <ModuleInfo key="moduleinfo" moduleInfo={itemInfo.moduleInfo} />
        )}
        <Suspense fallback={loadingItemPart()}>
          {itemInfo?.learn && (
            <SchematicDropInfo key="schematicInfo" item={itemInfo} />
          )}
        </Suspense>
        <Suspense fallback={loadingItemPart()}>
          <WikiDescription key="wikidescription" name={itemName} />
        </Suspense>
        <Suspense fallback={loadingItemPart()}>
          <CanBeUsedInfo key="CanBeUsedInfo" name={itemName} items={allItems} />
        </Suspense>
        <Suspense fallback={loadingItemPart()}>
          {itemInfo?.droppedBy && (
            <DropsInfo key="dropInfo" drops={itemInfo?.droppedBy} />
          )}
        </Suspense>
        <Suspense fallback={loadingItemPart()}>
          {itemInfo?.drops && (
            <CreatureDropsInfo key="droppedInfo" drops={itemInfo?.drops} />
          )}
        </Suspense>
        <Suspense fallback={loadingItemPart()}>
          <ExtraInfo
            markdown={initial ? data?.markdown : undefined}
            type="items"
            name={itemName}
          />
        </Suspense>
        <Suspense fallback={loadingItemPart()}>
          <Comments key="comments" name={itemName} />
        </Suspense>
      </div>
    </div>
  );
};

export default ItemWiki;
