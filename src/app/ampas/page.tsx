import type { Metadata } from "next";
import nextDynamic from "next/dynamic";
import { getActiveAmpasListingsDto } from "@/lib/dal/marketplace";
import { SectionShell } from "@/components/ui/section-shell";
import { AmpasSkeleton } from "@/components/ui/skeletons";
import { getRequestLocale } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n/dictionaries";

export const dynamic = "force-dynamic";

// Lazy load AmpasShell with SSR enabled for B2B SEO indexation
const AmpasShell = nextDynamic(
  () => import("@/components/ampas/ampas-shell").then((m) => m.AmpasShell),
  {
    loading: () => <AmpasSkeleton />,
    ssr: true,
  }
);

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();

  return {
    title: translate(locale, "publicPages.ampasMetadataTitle"),
    description: translate(locale, "publicPages.ampasMetadataDescription"),
  };
}

export default async function AmpasPage() {
  const locale = await getRequestLocale();
  const listings = await getActiveAmpasListingsDto();

  return (
    <SectionShell
      eyebrow={translate(locale, "publicPages.circularEconomy")}
      title={translate(locale, "publicPages.ampasTitle")}
    >
      <div className="mt-8">
        <AmpasShell listings={listings} />
      </div>
    </SectionShell>
  );
}
