import type { Metadata } from "next";
import nextDynamic from "next/dynamic";
import {
  getProductCategoriesDto,
  getPublicPromoSuggestionsDto,
  getPublishedProductsDto,
  getBundlesDto,
  getSellersDto,
} from "@/lib/dal/marketplace";
import { SectionShell } from "@/components/ui/section-shell";
import { CatalogSkeleton } from "@/components/ui/skeletons";
import { getRequestLocale } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n/dictionaries";

export const dynamic = "force-dynamic";

// Dynamically import CatalogShell with Server-Side Rendering enabled but chunking the Client JS
const CatalogShell = nextDynamic(
  () => import("@/components/catalog/catalog-shell").then((m) => m.CatalogShell),
  {
    loading: () => <CatalogSkeleton />,
    ssr: true,
  }
);

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();

  return {
    title: translate(locale, "catalog.metadataTitle"),
    description: translate(locale, "catalog.metadataDescription"),
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const { search } = await searchParams;
  const locale = await getRequestLocale();
  const [products, categories, promos, bundles, sellers] = await Promise.all([
    getPublishedProductsDto({ searchQuery: search }),
    getProductCategoriesDto(),
    getPublicPromoSuggestionsDto(),
    getBundlesDto(),
    getSellersDto(),
  ]);

  return (
    <SectionShell
      eyebrow="Marketplace"
      title={translate(locale, "catalog.productCatalogTitle")}
    >
      <div className="mt-8">
        <CatalogShell
          products={products}
          categories={categories}
          promos={promos}
          bundles={bundles}
          sellers={sellers}
          initialSearchQuery={search ?? ""}
        />
      </div>
    </SectionShell>
  );
}
