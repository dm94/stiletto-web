import type { Item as ItemType } from "@ctypes/item";
import type React from "react";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { FaPlus } from "react-icons/fa";

interface ItemProps {
  item: ItemType | null;
  onAdd: (name: string) => void;
}

const Item: React.FC<ItemProps> = memo(({ item, onAdd }) => {
  const { t } = useTranslation();

  if (!item) {
    return null;
  }

  return (
    <div
      className="flex h-full items-center justify-between gap-2 border-b border-gray-700 bg-gray-800 px-3 transition-colors hover:bg-gray-700"
      data-testid="list-group-item"
    >
      <span className="min-w-0 flex-1 break-words text-sm text-gray-300 sm:text-base">
        {t(item?.name, { ns: "items" })}
      </span>
      <button
        type="button"
        className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-lg bg-green-600 p-2 text-white hover:bg-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
        aria-label={t("common.addItem")}
        onClick={() => onAdd(item?.name)}
      >
        <FaPlus />
      </button>
    </div>
  );
});

export default Item;
