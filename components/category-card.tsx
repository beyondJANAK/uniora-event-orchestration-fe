import Link from "next/link";
import type { MasterDataRes } from "@/lib/types";
import Icon from "./icon";

const ICON_NAMES = ["tag", "star", "calendar", "ticket", "users", "image", "globe", "bar-chart"];

export default function CategoryCard({ category, index = 0 }: { category: MasterDataRes; index?: number }) {
  const iconName = category.iconName || ICON_NAMES[index % ICON_NAMES.length];
  const color = category.colorCode || "#d97706";

  return (
    <Link href={`/events?categoryId=${category.id}`} className="category-card">
      <span className="category-card__icon" style={{ background: color }}>
        <Icon name={iconName} size={22} />
      </span>
      <span className="category-card__name">{category.name}</span>
    </Link>
  );
}
