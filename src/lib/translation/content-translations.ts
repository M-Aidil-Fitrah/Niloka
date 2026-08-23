import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import type { Product } from "@/lib/contracts";
import { prisma } from "@/lib/db/prisma";
import { generateAiText } from "@/lib/ai/providers";
import type { Locale } from "@/lib/i18n/config";

const ENGLISH_LOCALE: Locale = "en";
const PRODUCT_ENTITY = "PRODUCT";
const COMMUNITY_POST_ENTITY = "COMMUNITY_POST";
const COMMUNITY_COMMENT_ENTITY = "COMMUNITY_COMMENT";

type TranslationStatus = "READY" | "FAILED";

type TranslationRow = {
  entityId: string;
  sourceHash: string;
  fields: Prisma.JsonValue;
  providerUsed: string | null;
  status: TranslationStatus;
};

type ProductTranslationFields = {
  name?: string;
  shortDescription?: string;
  imageAlt?: string;
  galleryAlt?: string[];
};

function stableHash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function getProductSource(product: Pick<Product, "name" | "shortDescription" | "image" | "gallery">) {
  return {
    name: product.name,
    shortDescription: product.shortDescription,
    imageAlt: product.image.alt,
    galleryAlt: product.gallery.map((image) => image.alt),
  };
}

export function getProductSourceHash(
  product: Pick<Product, "name" | "shortDescription" | "image" | "gallery">,
): string {
  return stableHash(getProductSource(product));
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeProductTranslationFields(value: Prisma.JsonValue): ProductTranslationFields | null {
  if (!isObject(value)) return null;

  return {
    name: typeof value.name === "string" ? value.name : undefined,
    shortDescription:
      typeof value.shortDescription === "string" ? value.shortDescription : undefined,
    imageAlt: typeof value.imageAlt === "string" ? value.imageAlt : undefined,
    galleryAlt: Array.isArray(value.galleryAlt)
      ? value.galleryAlt.filter((item): item is string => typeof item === "string")
      : undefined,
  };
}

function applyProductFields(product: Product, fields: ProductTranslationFields): Product {
  return {
    ...product,
    name: fields.name?.trim() || product.name,
    shortDescription: fields.shortDescription?.trim() || product.shortDescription,
    image: {
      ...product.image,
      alt: fields.imageAlt?.trim() || product.image.alt,
    },
    gallery: product.gallery.map((image, index) => ({
      ...image,
      alt: fields.galleryAlt?.[index]?.trim() || image.alt,
    })),
  };
}

export async function applyProductTranslations(
  products: Product[],
  locale: Locale,
): Promise<Product[]> {
  if (locale !== ENGLISH_LOCALE || products.length === 0) {
    return products;
  }

  const ids = products.map((product) => product.id);
  let rows: TranslationRow[] = [];
  try {
    rows = await prisma.$queryRaw<TranslationRow[]>`
      SELECT
        "entity_id" AS "entityId",
        "source_hash" AS "sourceHash",
        "fields",
        "provider_used" AS "providerUsed",
        "status"
      FROM "content_translations"
      WHERE "entity_type" = ${PRODUCT_ENTITY}
        AND "locale" = ${locale}
        AND "status" = 'READY'
        AND "entity_id" IN (${Prisma.join(ids)})
    `;
  } catch (error) {
    console.error("Failed to read product translation cache:", error);
    return products;
  }

  const byId = new Map(rows.map((row) => [row.entityId, row]));

  return products.map((product) => {
    const row = byId.get(product.id);
    if (!row || row.sourceHash !== getProductSourceHash(product)) {
      return product;
    }

    const fields = normalizeProductTranslationFields(row.fields);
    return fields ? applyProductFields(product, fields) : product;
  });
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced?.[1] ?? text;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;

  try {
    const parsed: unknown = JSON.parse(raw.slice(start, end + 1));
    return isObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function normalizeGeneratedProductTranslation(text: string): ProductTranslationFields | null {
  const parsed = extractJsonObject(text);
  if (!parsed) return null;

  const fields = normalizeProductTranslationFields(parsed as Prisma.JsonObject);
  if (!fields?.name && !fields?.shortDescription && !fields?.imageAlt) {
    return null;
  }

  return fields;
}

function buildProductTranslationPrompt(product: Product): string {
  return [
    "You are NILOKA's bilingual marketplace localization assistant.",
    "Translate the Indonesian product content into clear, natural English.",
    "Preserve brand names, product names, patchouli/Nilam terminology when appropriate, and do not add claims, certifications, medical benefits, ingredients, prices, origins, or guarantees that are not present in the source.",
    "Return ONLY valid JSON with this exact shape:",
    '{"name":"...","shortDescription":"...","imageAlt":"...","galleryAlt":["..."]}',
    "",
    "Source product:",
    JSON.stringify(getProductSource(product), null, 2),
  ].join("\n");
}

async function upsertTranslation(params: {
  entityType: string;
  entityId: string;
  locale: Locale;
  sourceHash: string;
  fields: Prisma.InputJsonValue;
  providerUsed: string | null;
  status: TranslationStatus;
}) {
  await prisma.$executeRaw`
    INSERT INTO "content_translations" (
      "id",
      "entity_type",
      "entity_id",
      "locale",
      "source_hash",
      "fields",
      "provider_used",
      "status",
      "created_at",
      "updated_at"
    )
    VALUES (
      ${randomUUID()},
      ${params.entityType},
      ${params.entityId},
      ${params.locale},
      ${params.sourceHash},
      ${JSON.stringify(params.fields)}::jsonb,
      ${params.providerUsed},
      ${params.status},
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    )
    ON CONFLICT ("entity_type", "entity_id", "locale")
    DO UPDATE SET
      "source_hash" = EXCLUDED."source_hash",
      "fields" = EXCLUDED."fields",
      "provider_used" = EXCLUDED."provider_used",
      "status" = EXCLUDED."status",
      "updated_at" = CURRENT_TIMESTAMP
  `;
}

export async function generateProductEnglishTranslation(product: Product): Promise<void> {
  const sourceHash = getProductSourceHash(product);

  try {
    const result = await generateAiText(buildProductTranslationPrompt(product));
    const fields = normalizeGeneratedProductTranslation(result.text);

    if (!fields) {
      throw new Error("AI returned invalid product translation JSON.");
    }

    await upsertTranslation({
      entityType: PRODUCT_ENTITY,
      entityId: product.id,
      locale: ENGLISH_LOCALE,
      sourceHash,
      fields,
      providerUsed: result.providerUsed,
      status: "READY",
    });
  } catch (error) {
    console.error("Failed to generate product translation:", error);
    try {
      await upsertTranslation({
        entityType: PRODUCT_ENTITY,
        entityId: product.id,
        locale: ENGLISH_LOCALE,
        sourceHash,
        fields: {},
        providerUsed: null,
        status: "FAILED",
      });
    } catch (persistError) {
      console.error("Failed to persist product translation failure:", persistError);
    }
  }
}

export async function translateCommunityText(params: {
  entityType: "post" | "comment";
  entityId: string;
  sourceText: string;
}): Promise<{ translatedText: string; cached: boolean }> {
  const entityType = params.entityType === "post" ? COMMUNITY_POST_ENTITY : COMMUNITY_COMMENT_ENTITY;
  const sourceHash = stableHash({ text: params.sourceText });

  const existing = await prisma.$queryRaw<TranslationRow[]>`
    SELECT
      "entity_id" AS "entityId",
      "source_hash" AS "sourceHash",
      "fields",
      "provider_used" AS "providerUsed",
      "status"
    FROM "content_translations"
    WHERE "entity_type" = ${entityType}
      AND "entity_id" = ${params.entityId}
      AND "locale" = ${ENGLISH_LOCALE}
      AND "status" = 'READY'
    LIMIT 1
  `;

  const cached = existing[0];
  if (cached?.sourceHash === sourceHash && isObject(cached.fields)) {
    const translatedText = cached.fields.translatedText;
    if (typeof translatedText === "string" && translatedText.trim()) {
      return { translatedText, cached: true };
    }
  }

  const result = await generateAiText(
    [
      "Translate this Indonesian NILOKA community discussion text into natural English.",
      "Keep the meaning intact. Do not add advice, facts, diagnosis, or extra claims.",
      "Return only the translated text without Markdown fences.",
      "",
      params.sourceText,
    ].join("\n"),
  );
  const translatedText = result.text.trim();

  await upsertTranslation({
    entityType,
    entityId: params.entityId,
    locale: ENGLISH_LOCALE,
    sourceHash,
    fields: { translatedText },
    providerUsed: result.providerUsed,
    status: "READY",
  });

  return { translatedText, cached: false };
}
