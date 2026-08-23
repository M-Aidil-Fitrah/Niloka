import type { Metadata } from "next";
import nextDynamic from "next/dynamic";
import {
  getPassportsDto,
  getPublishedProductsDto,
} from "@/lib/dal/marketplace";
import { SectionShell } from "@/components/ui/section-shell";
import { PassportSkeleton } from "@/components/ui/skeletons";
import { getRequestLocale } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n/dictionaries";

export const dynamic = "force-dynamic";

// Dynamically import PassportShell with SSR enabled for SEO indexing
const PassportShell = nextDynamic(
  () => import("@/components/passport/passport-shell").then((m) => m.PassportShell),
  {
    loading: () => <PassportSkeleton />,
    ssr: true,
  }
);

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();

  return {
    title: translate(locale, "publicPages.passportMetadataTitle"),
    description: translate(locale, "publicPages.passportMetadataDescription"),
  };
}

export default async function PassportPage() {
  const locale = await getRequestLocale();
  const [products, passports] = await Promise.all([
    getPublishedProductsDto(),
    getPassportsDto(),
  ]);

  return (
    <SectionShell
      eyebrow={translate(locale, "publicPages.transparency")}
      title="Nilam Passport"
    >
      <div className="mt-8">
        <PassportShell products={products} passports={passports} />
      </div>
    </SectionShell>
  );
}
