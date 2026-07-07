import Link from "next/link";
import type { MasterDataRes } from "@/lib/types";
import Icon from "./icon";
import { resolveIconName } from "@/lib/icon-utils";

const FALLBACK_ICONS = ["tag", "star", "calendar", "ticket", "users", "image", "globe", "bar-chart"];
const FALLBACK_COLORS = ["#d97706","#0ea5e9","#10b981","#8b5cf6","#ef4444","#f59e0b","#06b6d4","#84cc16"];

export default function CategoryCard({ category, index = 0 }: { category: MasterDataRes; index?: number }) {
  const iconName = resolveIconName(category.iconName) || FALLBACK_ICONS[index % FALLBACK_ICONS.length];
  const color = category.colorCode || FALLBACK_COLORS[index % FALLBACK_COLORS.length];

  return (
    <Link href={`/events?categoryId=${category.id}`} className="category-card">
      <span className="category-card__icon" style={{ background: color }}>
        <Icon name={iconName} size={22} />
      </span>
      <span className="category-card__name">{category.name}</span>
    </Link>
  );
}
