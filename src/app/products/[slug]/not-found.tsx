import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getRequestLocale } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n/dictionaries";

export default async function ProductNotFound() {
  const locale = await getRequestLocale();

  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center sm:px-6 sm:py-32 lg:px-8">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">404</p>
      <h1 className="mt-2 font-serif-accent text-4xl font-bold tracking-tight text-brand-950 sm:text-5xl">
        {translate(locale, "catalog.notFoundHeading")}
      </h1>
      <p className="mt-4 text-base text-ink-600">
        {translate(locale, "catalog.notFoundBody")}
      </p>
      <div className="mt-8">
        <Link href="/products">
          <Button variant="secondary" size="md">
            {translate(locale, "catalog.backToCatalogShort")}
          </Button>
        </Link>
      </div>
    </div>
  );
}
