import { ArticleShell } from "@/components/articles/article-shell";
import { getArticlesDto } from "@/lib/dal/marketplace";
import { getRequestLocale } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n/dictionaries";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getRequestLocale();

  return {
    title: translate(locale, "publicPages.articleMetadataTitle"),
    description: translate(locale, "publicPages.articleMetadataDescription"),
  };
}

export default async function ArtikelPage() {
  const articles = await getArticlesDto();

  return <ArticleShell articles={articles} />;
}
