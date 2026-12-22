import type { Item as ItemType } from "@ctypes/item";
import { useVirtualizer } from "@tanstack/react-virtual";
import type React from "react";
import { memo, useRef } from "react";
import Item from "./Item";

interface ItemsProps {
  items: ItemType[];
  onAdd: (itemName: string, count?: number) => void;
}

const Items: React.FC<ItemsProps> = memo(({ items = [], onAdd }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => containerRef.current,
    estimateSize: () => 56,
    overscan: 10,
  });

  if (items?.length <= 0) {
    return null;
  }

  const itemsToShow = virtualizer.getVirtualItems();

  return (
    <div
      ref={containerRef}
      style={{
        height: "100%",
        width: "100%",
        overflow: "auto",
        position: "relative",
      }}
    >
      {itemsToShow.map((item) => (
        <div
          key={item.index}
          style={{
            position: "absolute",
            transform: `translateY(${item.start}px)`,
            width: "100%",
            height: `${item.size}px`,
          }}
        >
          <Item onAdd={onAdd} item={items[item.index]} />
        </div>
      ))}
    </div>
  );
});

export default Items;
