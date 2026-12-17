import type { Brand } from "@/api/brands";

import BrandCard from "./BrandCard";

type BrandGridProps = {
  brands: Brand[];
  deletingBrandId: number | null;
  onOpenBrand: (brandId: number) => void;
  onEditBrand: (brand: Brand) => void;
  onDeleteBrand: (brand: Brand) => void;
};

export default function BrandGrid({
  brands,
  deletingBrandId,
  onOpenBrand,
  onEditBrand,
  onDeleteBrand,
}: BrandGridProps) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {brands.map((brand) => (
        <BrandCard
          key={brand.id}
          name={brand.name}
          slug={brand.slug}
          modelCount={brand.modelCount}
          models={brand.models}
          gsmarenaSlug={brand.gsmarenaSlug}
          specsSource={brand.specsSource}
          mediaSource={brand.mediaSource}
          deleting={deletingBrandId === brand.id}
          onOpen={() => onOpenBrand(brand.id)}
          onEdit={() => onEditBrand(brand)}
          onDelete={() => onDeleteBrand(brand)}
        />
      ))}
    </div>
  );
}
