import type { CategoryColorId, CategoryItem } from "@/types/life-os";

export interface CategoryColorOption {
  id: CategoryColorId;
  label: string;
  hex: string;
}

export const CATEGORY_COLOR_PALETTE: CategoryColorOption[] = [
  { id: "sky", label: "Sky", hex: "#38BDF8" },
  { id: "indigo", label: "Indigo", hex: "#6366F1" },
  { id: "amber", label: "Amber", hex: "#F59E0B" },
  { id: "coral", label: "Coral", hex: "#E07A5F" },
  { id: "rose", label: "Rose", hex: "#F43F5E" },
  { id: "teal", label: "Teal", hex: "#14B8A6" },
  { id: "violet", label: "Violet", hex: "#8B5CF6" },
  { id: "slate", label: "Slate", hex: "#64748B" },
];

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: "cat_real_work", name: "Career", color: "sky" },
  { id: "cat_digital_products", name: "Digital Products", color: "indigo" },
  { id: "cat_faceless_video", name: "Faceless Video", color: "amber" },
  { id: "cat_personal", name: "Personal", color: "slate" },
];

export function getPaletteColorHex(color: CategoryColorId): string {
  return (
    CATEGORY_COLOR_PALETTE.find((item) => item.id === color)?.hex ?? "#64748B"
  );
}

export function getCategoryColorHex(
  categoryName: string,
  categories: CategoryItem[]
): string {
  const match = categories.find(
    (cat) => cat.name.toLowerCase() === categoryName.toLowerCase()
  );
  if (match) {
    return getPaletteColorHex(match.color);
  }
  const defaultMatch = DEFAULT_CATEGORIES.find(
    (cat) => cat.name.toLowerCase() === categoryName.toLowerCase()
  );
  return getPaletteColorHex(defaultMatch?.color ?? "slate");
}
