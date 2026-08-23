"use client";

import { ClipboardCheck, Users, ShieldAlert, Award, TrendingUp } from "lucide-react";
import { DashboardStatsCard } from "../dashboard/dashboard-layout";
import { useLocale } from "@/context/locale-context";

const DISTRIBUTION_BAR_COLORS = ["bg-brand-900", "bg-emerald-600", "bg-amber-600", "bg-blue-600"];

type AdminStatsProps = {
  queueCount: number;
  sellerCount: number;
  productCount: number;
  validationSummary: { day: string; approved: number; rejected: number }[];
  distribution: { type: string; count: number }[];
  todayQueued: number;
  thisWeekSellers: number;
  validatedPassports: number;
  stalePassportCount: number;
};

export function AdminStats({ queueCount, sellerCount, productCount, validationSummary, distribution, todayQueued, thisWeekSellers, validatedPassports, stalePassportCount }: AdminStatsProps) {
  const { t } = useLocale();
  const maxVal = Math.max(1, ...validationSummary.map((d) => d.approved + d.rejected));
  const totalDist = distribution.reduce((s, d) => s + d.count, 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* 1. Stats Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardStatsCard
          title={t("adminReview.validationQueue")}
          value={`${queueCount} ${t("adminReview.submissions")}`}
          icon={ClipboardCheck}
          trend={{ type: "up", label: t("adminReview.needsReviewToday").replace("{count}", String(todayQueued)) }}
          sparkline="M0,10 Q25,25 50,5 T75,20 T100,10"
          theme="gold"
        />
        <DashboardStatsCard
          title={t("adminReview.sellerPartners")}
          value={`${sellerCount} UMKM`}
          icon={Users}
          trend={{ type: "up", label: t("adminReview.joinedThisWeek").replace("{count}", String(thisWeekSellers)) }}
          sparkline="M0,25 Q15,10 30,20 T60,5 T90,15"
          theme="brand"
        />
        <DashboardStatsCard
          title={t("adminReview.registeredProducts")}
          value={`${productCount} ${t("adminReview.registeredItems")}`}
          icon={Award}
          trend={{ type: "up", label: t("adminReview.validatedPassportCount").replace("{count}", String(validatedPassports)) }}
          sparkline="M0,15 Q20,10 40,25 T80,10 T100,5"
          theme="cream"
        />
        <DashboardStatsCard
          title={t("adminReview.systemActivity")}
          value={t("adminReview.online")}
          icon={ShieldAlert}
          trend={{ type: "up", label: t("adminReview.servicesSafe") }}
          theme="cream"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Weekly Bar Chart (CSS-based) */}
        <div className="lg:col-span-2 rounded-[28px] border border-line bg-white-soft p-6 sm:p-8 space-y-6 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="text-sm font-extrabold text-brand-950">{t("adminReview.weeklyValidationActivity")}</h4>
              <p className="text-xs text-ink-500 mt-0.5">{t("adminReview.weeklyValidationBody")}</p>
            </div>
            <div className="flex gap-4 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-brand-900">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-900 block" /> {t("adminReview.approved")}
              </span>
              <span className="flex items-center gap-1.5 text-red-650">
                <span className="w-2.5 h-2.5 rounded-full bg-red-650 block" /> {t("adminReview.rejected")}
              </span>
            </div>
          </div>

          {/* Bar Chart Graphics */}
          <div className="flex items-end justify-between gap-2.5 pt-8 h-48 border-b border-line pb-2">
            {validationSummary.map((item) => {
              const approveHeight = (item.approved / maxVal) * 100;
              const rejectHeight = (item.rejected / maxVal) * 100;

              return (
                <div key={item.day} className="flex-1 flex flex-col items-center gap-2 group relative">
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 bg-brand-950 text-white-soft text-[10px] font-bold px-2 py-1 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-10 text-center shadow-md">
                    <div>{item.day}</div>
                    <div className="text-emerald-400 font-extrabold">{item.approved} {t("adminReview.approved")}</div>
                    {item.rejected > 0 && <div className="text-red-400 font-extrabold">{item.rejected} {t("adminReview.rejected")}</div>}
                  </div>

                  <div className="w-full flex items-end gap-1.5 max-w-[40px] h-full justify-center">
                    <div
                      style={{ height: `${approveHeight}%` }}
                      className="w-3 bg-brand-900 rounded-t-md transition-all duration-500 hover:opacity-85"
                    />
                    {item.rejected > 0 && (
                      <div
                        style={{ height: `${rejectHeight}%` }}
                        className="w-3 bg-red-650 rounded-t-md transition-all duration-500 hover:opacity-85"
                      />
                    )}
                  </div>
                  <span className="text-[10px] font-extrabold text-ink-500">{item.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Categories Breakdown */}
        <div className="rounded-[28px] border border-line bg-white-soft p-6 sm:p-8 space-y-6 flex flex-col justify-between">
          <div>
            <h4 className="text-sm font-extrabold text-brand-950">{t("adminReview.workDistribution")}</h4>
            <p className="text-xs text-ink-500 mt-0.5">{t("adminReview.workDistributionBody")}</p>
          </div>

          <div className="space-y-4">
            {distribution.map((dist, idx) => {
              const pct = totalDist > 0 ? Math.round((dist.count / totalDist) * 100) : 0;
              return (
                <div key={dist.type} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-ink-700">{dist.type}</span>
                    <span className="font-extrabold text-brand-950">{dist.count} {t("adminReview.filesUnit")}</span>
                  </div>
                  <div className="w-full bg-cream-100 rounded-full h-2">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`${DISTRIBUTION_BAR_COLORS[idx % DISTRIBUTION_BAR_COLORS.length]} h-2 rounded-full`}
                    />
                  </div>
                </div>
              );
            })}
            {distribution.length === 0 && (
              <p className="text-xs text-ink-500 py-4 text-center">{t("adminReview.noValidationData")}</p>
            )}
          </div>

          {distribution.length > 0 && (
            <div className="p-3 bg-cream-50/50 border border-line rounded-2xl flex gap-2 items-center text-[10px] text-ink-650 font-bold">
              <TrendingUp className="h-4 w-4 text-brand-900 shrink-0" />
              <span>{t("adminReview.totalValidationFiles").replace("{count}", String(totalDist))}</span>
            </div>
          )}
        </div>
      </div>

      {/* 3. Welcome & Instructions */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-[28px] border border-line bg-white-soft p-6 sm:p-8 space-y-3">
          <h3 className="text-sm font-extrabold text-brand-950">{t("adminReview.sopTitle")}</h3>
          <p className="text-xs text-ink-600 leading-relaxed font-semibold">
            {t("adminReview.sopCopy").split("\n").map((line) => (
              <span key={line} className="block">{line}</span>
            ))}
          </p>
        </div>

        <div className="rounded-[28px] border border-line bg-white-soft p-6 sm:p-8 space-y-3">
          <h3 className="text-sm font-extrabold text-brand-950">{t("adminReview.systemNotice")}</h3>
          <div className="space-y-2">
            {stalePassportCount > 0 && (
              <div className="flex gap-2.5 items-start text-xs font-semibold text-ink-650">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mt-1.5 animate-pulse" />
                <span>{t("adminReview.stalePassportNotice").replace("{count}", String(stalePassportCount))}</span>
              </div>
            )}
            <div className="flex gap-2.5 items-start text-xs font-semibold text-ink-650">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
              <span>{t("adminReview.aiMonitoringActive")}</span>
            </div>
            {stalePassportCount === 0 && (
              <div className="flex gap-2.5 items-start text-xs font-semibold text-ink-650">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0 mt-1.5" />
                <span>{t("adminReview.allOnTime")}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
