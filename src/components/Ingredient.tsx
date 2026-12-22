import { useUnresolvedReferences } from "./Wiki/WikiData";
import type React from "react";
import { useState, memo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { FaChevronUp, FaChevronDown } from "react-icons/fa";
import Icon from "./Icon";
import Ingredients from "./Ingredients";
import { getItemUrl } from "@functions/utils";
import type { CustomItem } from "@ctypes";
import { RarityTierEnum } from "@ctypes/item";

interface IngredientProps {
  ingredient: CustomItem;
  value: number;
}

const Ingredient: React.FC<IngredientProps> = memo(({ ingredient, value }) => {
  const [showList, setShowList] = useState<boolean>(false);
  const { t } = useTranslation();

  const hasIngredients =
    ingredient?.ingredients && ingredient?.ingredients.length > 0;

  const unresolved = useUnresolvedReferences("item");
  const url = unresolved?.includes(ingredient.name)
    ? undefined
    : getItemUrl(ingredient.name);

  const getRarityColor = useCallback((value: RarityTierEnum) => {
    let color: string;

    switch (value) {
      case RarityTierEnum.LEGENDARY:
        color = "bg-yellow-500";
        break;
      case RarityTierEnum.EPIC:
        color = "bg-red-500";
        break;
      case RarityTierEnum.RARE:
        color = "bg-blue-500";
        break;
      case RarityTierEnum.UNCOMMON:
        color = "bg-green-500";
        break;
      default:
        color = "bg-gray-500";
    }

    return `shrink-0 p-1 rounded-lg ${color}`;
  }, []);

  const subList =
    showList && ingredient?.ingredients && ingredient?.ingredients.length > 0
      ? ingredient?.ingredients.map((ingredients) => {
          const subIngredientsKey =
            ingredients.ingredients
              ?.map((subIngredient) =>
                [subIngredient.name, subIngredient.count].join("-"),
              )
              .join("|") ?? "no-ingredients";

          const subListKey = [
            String(ingredient?.name),
            ingredients.station ?? "no-station",
            ingredients.time ?? "no-time",
            ingredients.output ?? "no-output",
            subIngredientsKey,
            value,
          ].join("-");
          return (
            <div
              className="mt-3 p-3 bg-gray-700 rounded-lg border-l-2 border-green-500"
              key={subListKey}
            >
              <Ingredients
                crafting={ingredients}
                value={
                  ingredients.output
                    ? (ingredient?.count ?? 1 * value) / ingredients.output
                    : (ingredient?.count ?? 1 * value)
                }
              />
            </div>
          );
        })
      : null;

  return (
    <div className="w-full" data-testid="ingredient">
      {hasIngredients ? (
        <button
          type="button"
          className="flex items-center space-x-3 w-full text-left bg-transparent border-0 p-0 text-green-400 cursor-pointer hover:text-green-300 transition-colors duration-200"
          onClick={() => setShowList(!showList)}
          aria-expanded={showList}
        >
          <div className="shrink-0 bg-gray-700 p-1 rounded-lg">
            <Icon key={ingredient?.name} name={ingredient?.name} width={36} />
          </div>
          <div className="grow">
            <div className="flex items-center">
              {ingredient?.count != null && value != null && (
                <span className="font-bold mr-2 text-yellow-400 text-lg">
                  {Math.ceil(ingredient?.count * value)}×
                </span>
              )}
              <span className="font-medium text-neutral-300">
                {t(ingredient?.name, { ns: "items" })}
              </span>
              <span className="ml-2 text-gray-400 bg-gray-700 rounded-full w-5 h-5 flex items-center justify-center">
                {showList ? (
                  <FaChevronUp className="text-xs" />
                ) : (
                  <FaChevronDown className="text-xs" />
                )}
              </span>
            </div>
            {ingredient?.category && (
              <div className="text-sm text-gray-400 mt-1">
                {t(ingredient.category)}
              </div>
            )}
          </div>
          {ingredient?.rarity && (
            <div
              title={t(`rarity.${ingredient?.rarity}`)}
              className={getRarityColor(ingredient?.rarity)}
            ></div>
          )}
        </button>
      ) : (
        <div className="flex items-center space-x-3">
          <div className="shrink-0 bg-gray-700 p-1 rounded-lg">
            <Icon key={ingredient?.name} name={ingredient?.name} width={36} />
          </div>
          <div className="grow">
            <div className="flex items-center">
              {ingredient?.count != null && value != null && (
                <span className="font-bold mr-2 text-yellow-400 text-lg">
                  {Math.ceil(ingredient?.count * value)}×
                </span>
              )}
              <a
                href={url}
                className={
                  url
                    ? "text-blue-400 hover:text-blue-300 transition-colors duration-200 font-medium"
                    : "text-neutral-300"
                }
              >
                {t(ingredient?.name, { ns: "items" })}
              </a>
            </div>
            {ingredient?.category && (
              <div className="text-sm text-gray-400 mt-1">
                {t(ingredient.category)}
              </div>
            )}
          </div>
          {ingredient?.rarity && (
            <div
              title={t(`rarity.${ingredient?.rarity}`)}
              className={getRarityColor(ingredient?.rarity)}
            ></div>
          )}
        </div>
      )}
      {hasIngredients && <div className="mt-2">{subList}</div>}
    </div>
  );
});

export default Ingredient;
