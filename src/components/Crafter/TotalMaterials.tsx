import type { Recipe } from "@ctypes/dto/recipe";
import type { CraftItem, ItemRecipe } from "@ctypes/item";
import { sendNotification } from "@functions/broadcast";
import { AnalyticsEvent, sendEvent } from "@functions/page-tracking";
import { addRecipe } from "@functions/requests/recipes";
import { getDomain, getItemUrl } from "@functions/utils";
import type React from "react";
import { memo, useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FaCopy, FaShareAlt } from "react-icons/fa";
import Icon from "../Icon";
import ListIngredients from "./ListIngredients";

interface TotalMaterialsProps {
  selectedItems: CraftItem[];
}

const TotalMaterials: React.FC<TotalMaterialsProps> = memo(
  ({ selectedItems }) => {
    const [recipeToken, setRecipeToken] = useState("");
    const { t } = useTranslation();

    const addRecipeRequest = useCallback(async (): Promise<void> => {
      sendEvent(AnalyticsEvent.SHARE, {
        props: {
          action: "addRecipe",
        },
      });

      try {
        const items: Recipe[] = selectedItems?.map((item) => ({
          name: item.name,
          count: item.count,
        }));

        const response = await addRecipe(items);
        if (response) {
          sendNotification("notification.share", "Information");
          setRecipeToken(response.token);
        }
      } catch {
        sendNotification("errors.apiConnection", "Error");
      }
    }, [selectedItems]);

    const shareButton = useCallback(
      (): React.ReactElement => (
        <button
          type="button"
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-green-600 p-2 px-3 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:cursor-not-allowed disabled:opacity-50"
          onClick={addRecipeRequest}
          title={t("common.share")}
          data-testid="share-crafter-btn"
          disabled={selectedItems?.length <= 0}
        >
          <FaShareAlt aria-hidden="true" /> {t("common.share")}
        </button>
      ),
      [addRecipeRequest, selectedItems, t],
    );

    const footerPart = useCallback((): React.ReactElement => {
      if (recipeToken.length > 0) {
        const url = `${getDomain()}/crafter?recipe=${recipeToken}`;
        return (
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              className="min-w-0 flex-1 rounded-lg border border-gray-600 bg-gray-700 p-2 text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              data-testid="share-crafter-input"
              aria-label={t("common.generateShareLink")}
              value={url}
              disabled
            />
            <div className="flex gap-2">
              <button
                className="inline-flex min-h-10 flex-1 items-center justify-center rounded-lg bg-blue-600 p-2 px-3 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:flex-none"
                type="button"
                onClick={() => navigator.clipboard.writeText(url)}
              >
                {t("common.copy")}
              </button>
              {shareButton()}
            </div>
          </div>
        );
      }
      return shareButton();
    }, [recipeToken, shareButton, t]);

    const itemsList = useMemo((): React.ReactElement[] => {
      return selectedItems?.map((item) => (
        <li
          className="inline-flex min-w-0 max-w-full items-center gap-1 text-neutral-300"
          key={`itemsList-${item.name}`}
        >
          <Icon key={item.name} name={item.name} /> {`${item.count}x `}
          <a
            href={getItemUrl(item.name)}
            className="break-words text-blue-400 hover:text-blue-300"
          >
            {t(item.name, { ns: "items" })}
          </a>
        </li>
      ));
    }, [selectedItems, t]);

    const calculateTotalIngredients = useMemo(() => {
      const totalIngredients: Array<{
        name: string;
        count: number;
        ingredients?: ItemRecipe[];
      }> = [];

      for (const item of selectedItems ?? []) {
        if (item?.crafting?.[0]?.ingredients != null) {
          const output = item.crafting[0].output ?? 1;
          for (const ingredient of item.crafting[0].ingredients) {
            const existingIngredient = totalIngredients.find(
              (ingre) => ingre.name === ingredient.name,
            );
            if (existingIngredient) {
              existingIngredient.count +=
                (ingredient.count / output) * item.count;
            } else {
              totalIngredients.push({
                name: ingredient.name,
                count: (ingredient.count / output) * item.count,
                ingredients: ingredient.ingredients,
              });
            }
          }
        }
      }

      return totalIngredients;
    }, [selectedItems]);

    const copyMaterials = useCallback((): void => {
      sendEvent(AnalyticsEvent.SHARE, {
        props: {
          action: "copyMaterials",
        },
      });

      let text = `${t("crafting.toMake")}:\n\n`;

      for (const item of selectedItems ?? []) {
        text += `${item.count}x ${t(item.name, { ns: "items" })} - `;
      }

      text += `\n\n${t("crafting.youNeedMaterials")}:\n\n`;

      for (const ingredient of calculateTotalIngredients) {
        text += `\t${ingredient.count}x ${t(ingredient.name)}\n`;
      }

      text += `\n${t("crafting.listOfMaterials")} ${getDomain()}`;

      navigator.clipboard.writeText(text);
      sendNotification("common.itemsCopiedToClipboard", "common.information");
    }, [selectedItems, t, calculateTotalIngredients]);

    return (
      <div className="bg-gray-800 border border-yellow-500 rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-yellow-500 p-3 sm:p-4">
          <h2 className="font-okami text-lg font-normal text-gray-300 sm:text-xl">
            {t("crafting.totalMaterials")}
          </h2>
          <button
            type="button"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 p-2 px-3 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            title={t("common.copyToClipboard")}
            aria-label={t("common.copyToClipboard")}
            data-testid="crafter-copy-clipboard"
            onClick={copyMaterials}
            disabled={selectedItems?.length <= 0}
          >
            <FaCopy aria-hidden="true" />
            <span className="hidden sm:inline">{t("common.copy")}</span>
          </button>
        </div>
        <div className="p-3 sm:p-4" id="list-all-items">
          <ul className="mb-4 flex flex-wrap gap-x-3 gap-y-2">{itemsList}</ul>
          <div>
            <ListIngredients selectedItems={selectedItems} />
            <div className="mt-2 break-words text-right text-sm text-gray-400">
              {t("crafting.listOfMaterials")} {getDomain()}
            </div>
          </div>
        </div>
        <div className="p-3 bg-gray-900 border-t border-gray-700 sm:p-4">
          {footerPart()}
        </div>
      </div>
    );
  },
);

export default TotalMaterials;
