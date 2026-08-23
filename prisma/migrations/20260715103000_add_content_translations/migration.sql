-- Add generic translation cache for localized business and community content.
CREATE TABLE "content_translations" (
    "id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "source_hash" TEXT NOT NULL,
    "fields" JSONB NOT NULL,
    "provider_used" TEXT,
    "status" TEXT NOT NULL DEFAULT 'READY',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "content_translations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "content_translations_entity_type_entity_id_locale_key"
    ON "content_translations"("entity_type", "entity_id", "locale");

CREATE INDEX "content_translations_entity_type_locale_status_idx"
    ON "content_translations"("entity_type", "locale", "status");
