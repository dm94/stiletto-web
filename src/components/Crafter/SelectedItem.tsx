import type { CraftItem, ProjectileDamage } from "@ctypes/item";
import { getItemUrl } from "@functions/utils";
import type React from "react";
import { useTranslation } from "react-i18next";
import CraftingTime from "../CraftingTime";
import Icon from "../Icon";
import Ingredients from "../Ingredients";
import Station from "../Station";

interface SelectedItemProps {
  item: CraftItem & { projectileDamage?: ProjectileDamage };
  onChangeCount: (itemName: string, count: number) => void;
}

const SelectedItem: React.FC<SelectedItemProps> = ({ item, onChangeCount }) => {
  const { t } = useTranslation();

  const showIngredient = () => {
    if (!item) {
      return null;
    }
    if (!item?.crafting) {
      return null;
    }

    const moreThanOne = item.crafting.length > 1;

    return item.crafting.map((ingredients, i) => {
      const ingredientRecipeKey =
        ingredients.ingredients
          ?.map((ingredient) => `${ingredient.name}-${ingredient.count}`)
          .join("|") ?? "no-ingredients";
      const recipeKey = [
        item.name,
        ingredients.station ?? "no-station",
        ingredients.time ?? "no-time",
        ingredients.output ?? "no-output",
        ingredientRecipeKey,
      ].join("-");
      return (
        <div
          className={`${
            moreThanOne
              ? "w-full border border-green-700"
              : "w-full border border-transparent"
          } p-3 sm:p-4 bg-gray-900 rounded-lg relative`}
          key={recipeKey}
        >
          {moreThanOne && (
            <div className="absolute top-2 right-2 bg-gray-800 text-gray-300 px-2 py-1 rounded text-xs font-medium">
              {t("crafting.recipe")} {i + 1}
            </div>
          )}
          <Ingredients
            crafting={ingredients}
            value={
              ingredients.output ? item.count / ingredients.output : item.count
            }
          />
          <div className="mt-4 flex flex-col space-y-2">
            {ingredients.station && <Station name={ingredients.station} />}
            {ingredients.time && (
              <CraftingTime time={ingredients.time} total={item.count} />
            )}
          </div>
        </div>
      );
    });
  };

  const showDamage = () => {
    if (!item?.projectileDamage?.damage) {
      return null;
    }

    return (
      <div className="w-full text-gray-300 p-3 sm:p-4 bg-gray-900 rounded-lg mt-4 border border-red-700">
        <div className="font-semibold text-white mb-3 text-lg">
          {t("common.damage")}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="bg-gray-800 p-3 rounded-lg text-center">
            <div className="text-xs text-gray-400 mb-1">100%</div>
            <div className="text-red-400 font-bold text-lg">
              {Math.round(item.projectileDamage.damage * item.count)}
            </div>
          </div>
          <div className="bg-gray-800 p-3 rounded-lg text-center">
            <div className="text-xs text-gray-400 mb-1">50%</div>
            <div className="text-red-400 font-bold text-lg">
              {Math.round(item.projectileDamage.damage * item.count * 0.5)}
            </div>
          </div>
          <div className="bg-gray-800 p-3 rounded-lg text-center">
            <div className="text-xs text-gray-400 mb-1">30%</div>
            <div className="text-red-400 font-bold text-lg">
              {Math.round(item.projectileDamage.damage * item.count * 0.3)}
            </div>
          </div>
          <div className="bg-gray-800 p-3 rounded-lg text-center">
            <div className="text-xs text-gray-400 mb-1">10%</div>
            <div className="text-red-400 font-bold text-lg">
              {Math.round(item.projectileDamage.damage * item.count * 0.1)}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const handleChange = (count: number) => {
    onChangeCount(item.name, item.count + count);
  };

  const url = getItemUrl(item.name);

  return (
    <div className="min-w-0 w-full" data-testid="selected-item">
      <div className="bg-gray-900 border border-gray-700 rounded-lg overflow-hidden shadow-lg">
        <div className="p-3 sm:p-4 text-center relative bg-gray-800 border-b border-gray-700">
          <button
            type="button"
            className="absolute top-2 right-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-white transition-colors duration-200"
            aria-label={t("common.removeItem")}
            onClick={() => onChangeCount(item.name, 0)}
          >
            <span
              aria-hidden="true"
              className="text-lg font-bold leading-none"
              style={{ marginTop: "-1px" }}
            >
              ×
            </span>
          </button>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3 pr-11 sm:pr-8">
            <div className="flex min-w-0 flex-1 basis-36 items-center justify-center gap-3">
              <Icon key={item.name} name={item.name} width={44} />
              <a
                href={url}
                className="min-w-0 break-words text-base font-medium text-blue-400 hover:text-blue-300 transition-colors duration-200 sm:text-lg"
              >
                {t(item.name, { ns: "items" })}
              </a>
            </div>
            <input
              type="number"
              className="w-20 shrink-0 rounded-lg border border-gray-600 bg-gray-700 p-2 text-center text-base font-bold text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:w-24 sm:text-lg"
              value={item.count}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                onChangeCount(item.name, Number.parseInt(e.target.value, 10))
              }
              inputMode="numeric"
              aria-label={t(item.name, { ns: "items" })}
              min="1"
              max="9999"
            />
          </div>
        </div>
        <div className="p-3 sm:p-4">
          <div className="flex flex-wrap gap-4">{showIngredient()}</div>
          {showDamage()}
        </div>
        <div className="p-3 sm:p-4 bg-gray-800 border-t border-gray-700">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            <button
              type="button"
              className="min-h-10 rounded-lg bg-green-600 p-2 text-sm font-medium text-white hover:bg-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 transition-colors duration-200"
              onClick={() => handleChange(1)}
            >
              +1
            </button>
            <button
              type="button"
              className="min-h-10 rounded-lg bg-green-600 p-2 text-sm font-medium text-white hover:bg-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 transition-colors duration-200"
              onClick={() => handleChange(10)}
            >
              +10
            </button>
            <button
              type="button"
              className="min-h-10 rounded-lg bg-green-600 p-2 text-sm font-medium text-white hover:bg-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 transition-colors duration-200"
              onClick={() => handleChange(100)}
            >
              +100
            </button>
            <button
              type="button"
              className="min-h-10 rounded-lg bg-red-600 p-2 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition-colors duration-200"
              onClick={() => handleChange(-1)}
            >
              -1
            </button>
            <button
              type="button"
              className="min-h-10 rounded-lg bg-red-600 p-2 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition-colors duration-200"
              onClick={() => handleChange(-10)}
            >
              -10
            </button>
            <button
              type="button"
              className="min-h-10 rounded-lg bg-red-600 p-2 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition-colors duration-200"
              onClick={() => handleChange(-100)}
            >
              -100
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SelectedItem;
