import React from "react";
import Link from "next/link";
import { FileCheck } from "lucide-react";
import { useLocale } from "@/context/locale-context";

interface StepSuccessProps {
  name: string;
  shopName: string;
}

export function StepSuccess({ name, shopName }: StepSuccessProps) {
  const { t } = useLocale();
  return (
    <div className="text-center py-6 space-y-5 animate-fade-in">
      <div className="h-16 w-16 bg-brand-100 rounded-full flex items-center justify-center mx-auto text-brand-900">
        <FileCheck className="h-9 w-9" />
      </div>
      <div className="space-y-2">
        <h2 className="text-2xl font-extrabold text-brand-950 font-accent tracking-tight">
          {t("applySeller.submissionSent")}
        </h2>
        <p className="text-xs text-ink-600 font-semibold leading-relaxed max-w-sm mx-auto">
          {t("applySeller.successBody")}
        </p>
      </div>
      <div className="pt-4 border-t border-line/25 max-w-xs mx-auto text-left space-y-2 text-[10px] text-ink-600 font-semibold">
        <div className="flex justify-between">
          <span>{t("applySeller.shopName")}</span>
          <span className="text-brand-950 font-bold">{shopName}</span>
        </div>
        <div className="flex justify-between">
          <span>{t("applySeller.owner")}</span>
          <span className="text-brand-950 font-bold">{name}</span>
        </div>
        <div className="flex justify-between">
          <span>{t("applySeller.verificationStatus")}</span>
          <span className="px-2 py-0.5 rounded-full bg-gold-100 text-gold-700 font-bold uppercase tracking-wider text-[8px]">
            {t("applySeller.pendingReview")}
          </span>
        </div>
      </div>
      <div className="pt-4">
        <Link
          href="/"
          className="inline-flex justify-center items-center py-2.5 px-6 border border-transparent rounded-full shadow-sm text-xs font-bold !text-white bg-brand-950 hover:bg-brand-900 transition-all cursor-pointer"
        >
          {t("applySeller.backToMarket")}
        </Link>
      </div>
    </div>
  );
}
