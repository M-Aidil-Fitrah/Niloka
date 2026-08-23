"use client";

import { useState } from "react";
import { Languages, Loader2, RotateCcw } from "lucide-react";
import { translateCommunityContentAction } from "@/lib/actions/community-actions";
import { useLocale } from "@/context/locale-context";

type TranslateTextProps = {
  entityType: "post" | "comment";
  entityId: string;
  sourceText: string;
};

export function TranslateText({ entityType, entityId, sourceText }: TranslateTextProps) {
  const { locale, t } = useLocale();
  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (locale !== "en" || !sourceText.trim()) {
    return null;
  }

  const handleTranslate = async () => {
    if (translatedText) {
      setTranslatedText(null);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    const result = await translateCommunityContentAction({
      entityType,
      entityId,
      sourceText,
    });
    setIsLoading(false);

    if (result.ok) {
      setTranslatedText(result.translatedText);
    } else {
      setError(result.message);
    }
  };

  return (
    <div className="mt-3 rounded-2xl border border-line/45 bg-cream-50/45 p-3">
      {translatedText ? (
        <p className="whitespace-pre-line text-xs leading-relaxed text-ink-750">
          {translatedText}
        </p>
      ) : error ? (
        <p className="text-xs font-semibold text-red-650">{error}</p>
      ) : null}
      <button
        type="button"
        onClick={handleTranslate}
        disabled={isLoading}
        className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-850 transition-all hover:border-brand-700 disabled:opacity-60"
      >
        {isLoading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : translatedText ? (
          <RotateCcw className="h-3.5 w-3.5" />
        ) : (
          <Languages className="h-3.5 w-3.5" />
        )}
        {isLoading
          ? t("common.translating")
          : translatedText
            ? t("common.showOriginal")
            : t("common.translate")}
      </button>
    </div>
  );
}
