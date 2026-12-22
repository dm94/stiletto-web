import { getCreatureUrl, getItemUrl } from "@functions/utils";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { useUnresolvedReferences } from "./WikiData";

type WikiReferenceProps = {
  type: "item" | "creature";
  name: string;
  children: ReactNode;
  className?: string;
  clientNavigation?: boolean;
};

export default function WikiReference({
  type,
  name,
  children,
  className,
  clientNavigation,
}: WikiReferenceProps) {
  const unresolved = useUnresolvedReferences(type);
  if (unresolved?.includes(name)) {
    return <span className="text-neutral-300">{children}</span>;
  }
  const url = type === "item" ? getItemUrl(name) : getCreatureUrl(name);
  return clientNavigation ? (
    <Link to={url} className={className}>
      {children}
    </Link>
  ) : (
    <a href={url} className={className}>
      {children}
    </a>
  );
}
