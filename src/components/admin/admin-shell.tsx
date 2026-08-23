"use client";

import { useState, useEffect } from "react";
import { LayoutDashboard, ClipboardCheck, FileText, CheckCircle2, XCircle, User, Store, ShoppingBag } from "lucide-react";
import { DashboardShell, DashboardSidebar, DashboardTopbar } from "../dashboard/dashboard-layout";
import { AdminStats } from "./admin-stats";
import { ValidationTable } from "./validation-table";
import { ReviewModal } from "./review-modal";
import type { AdminValidationItem, Seller } from "@/lib/contracts";
import { useAuth } from "@/context/auth-context";
import { approveValidationAction, rejectValidationAction, getAuditLogsAction, getAdminDashboardStatsAction, getAllUsersAction, getAllOrdersAction } from "@/lib/actions/admin-actions";
import { useLocale } from "@/context/locale-context";

type AdminShellProps = {
  validationItems: AdminValidationItem[];
  sellers: Seller[];
  productCount?: number;
};

export function AdminShell({ validationItems: initialItems, sellers, productCount = 0 }: AdminShellProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [validationItems, setValidationItems] = useState<AdminValidationItem[]>(initialItems);
  const [auditLogs, setAuditLogs] = useState<{ id: string; userId: string | null; action: string; target: string; targetId: string; metadata: string; createdAt: string }[]>([]);
  const [validationSummary, setValidationSummary] = useState<{ day: string; approved: number; rejected: number }[]>([]);
  const [distribution, setDistribution] = useState<{ type: string; count: number }[]>([]);
  const [todayQueued, setTodayQueued] = useState(0);
  const [thisWeekSellers, setThisWeekSellers] = useState(0);
  const [validatedPassports, setValidatedPassports] = useState(0);
  const [stalePassportCount, setStalePassportCount] = useState(0);
  const [users, setUsers] = useState<{ id: string; name: string | null; email: string | null; role: string; sellerId: string | null; createdAt: string }[]>([]);
  const [orders, setOrders] = useState<{ id: string; userName: string | null; status: string; grandTotal: number; itemCount: number; createdAt: string }[]>([]);
  const { user } = useAuth();
  const { t, dateLocale } = useLocale();

  // Sync initial items
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValidationItems(initialItems);
  }, [initialItems]);

  // Review modal state
  const [selectedItem, setSelectedItem] = useState<AdminValidationItem | null>(null);

  // Filter queued item count for tab notifications
  const queuedCount = validationItems.filter((i) => i.status === "queued").length;

  // Sidebar navigation configuration
  const navigation = [
    { id: "overview", label: t("dashboard.adminOverview"), icon: LayoutDashboard },
    { id: "moderation", label: t("dashboard.adminModeration"), icon: ClipboardCheck, count: queuedCount },
    { id: "sellers", label: t("dashboard.adminSellers"), icon: Store },
    { id: "users", label: t("dashboard.adminUsers"), icon: User },
    { id: "orders", label: t("dashboard.adminOrders"), icon: ShoppingBag },
    { id: "logs", label: t("dashboard.adminLogs"), icon: FileText },
  ];

  // Fetch dashboard stats on mount
  useEffect(() => {
    getAdminDashboardStatsAction()
      .then((stats) => {
        setValidationSummary(stats.validationSummary);
        setDistribution(stats.distribution);
        setTodayQueued(stats.todayQueued);
        setThisWeekSellers(stats.thisWeekSellers);
        setValidatedPassports(stats.validatedPassports);
        setStalePassportCount(stats.stalePassportCount);
      })
      .catch((err) => console.error("Failed to load admin stats", err));
  }, []);

  // Fetch data dynamically based on active tab
  useEffect(() => {
    if (activeTab === "logs") {
      getAuditLogsAction()
        .then((logs) => setAuditLogs(logs))
        .catch((err) => console.error("Failed to load audit logs", err));
    } else if (activeTab === "users") {
      getAllUsersAction()
        .then(setUsers)
        .catch((err) => console.error("Failed to load users", err));
    } else if (activeTab === "orders") {
      getAllOrdersAction()
        .then(setOrders)
        .catch((err) => console.error("Failed to load orders", err));
    }
  }, [activeTab]);

  // Map active tab to current panel component
  const renderContent = () => {
    switch (activeTab) {
      case "overview":
        return (
          <AdminStats
            queueCount={queuedCount}
            sellerCount={sellers.length}
            productCount={productCount}
            validationSummary={validationSummary}
            distribution={distribution}
            todayQueued={todayQueued}
            thisWeekSellers={thisWeekSellers}
            validatedPassports={validatedPassports}
            stalePassportCount={stalePassportCount}
          />
        );
      case "moderation":
        return (
          <ValidationTable
            items={validationItems}
            sellers={sellers}
            onReviewClick={setSelectedItem}
          />
        );
      case "sellers":
        return (
          <div className="rounded-[28px] border border-line bg-white-soft p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-base font-extrabold text-brand-950">{t("dashboard.sellersTitle")}</h3>
              <p className="text-xs text-ink-600 mt-1">{t("dashboard.sellersDescription")} ({sellers.length})</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-line/60 text-ink-700 font-bold uppercase tracking-wider">
                    <th className="p-3 font-bold">{t("dashboard.name")}</th>
                    <th className="p-3 font-bold">{t("dashboard.type")}</th>
                    <th className="p-3 font-bold">{t("dashboard.location")}</th>
                    <th className="p-3 font-bold">{t("dashboard.verificationStatus")}</th>
                    <th className="p-3 font-bold">{t("dashboard.rating")}</th>
                    <th className="p-3 font-bold">{t("dashboard.joined")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/35 font-medium text-brand-950">
                  {sellers.length === 0 ? (
                    <tr><td colSpan={6} className="p-6 text-center text-ink-600 font-bold">{t("dashboard.noRegisteredSellers")}</td></tr>
                  ) : (
                    sellers.map((s) => (
                      <tr key={s.id} className="hover:bg-cream-50/20 transition-colors">
                        <td className="p-3 font-extrabold">{s.displayName}</td>
                        <td className="p-3 uppercase text-[10px]">{s.type}</td>
                        <td className="p-3 text-ink-600">{s.location.city}, {s.location.province}</td>
                        <td className="p-3">
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                            s.verificationStatus === "verified" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" :
                            s.verificationStatus === "rejected" ? "bg-red-50 text-red-800 border border-red-200" :
                            "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}>
                            {s.verificationStatus === "verified" ? t("dashboard.verified") : s.verificationStatus === "rejected" ? t("dashboard.rejected") : t("dashboard.pending")}
                          </span>
                        </td>
                        <td className="p-3">{s.ratingAverage.toFixed(1)}</td>
                        <td className="p-3 text-ink-600">{new Date(s.joinedAt).toLocaleDateString(dateLocale)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      case "users":
        return (
          <div className="rounded-[28px] border border-line bg-white-soft p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-base font-extrabold text-brand-950">{t("dashboard.usersTitle")}</h3>
              <p className="text-xs text-ink-600 mt-1">{t("dashboard.usersDescription")} ({users.length})</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-line/60 text-ink-700 font-bold uppercase tracking-wider">
                    <th className="p-3 font-bold">{t("dashboard.name")}</th>
                    <th className="p-3 font-bold">{t("dashboard.email")}</th>
                    <th className="p-3 font-bold">{t("dashboard.role")}</th>
                    <th className="p-3 font-bold">Seller ID</th>
                    <th className="p-3 font-bold">{t("dashboard.registerDate")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/35 font-medium text-brand-950">
                  {users.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center text-ink-600 font-bold">{t("dashboard.noRegisteredUsers")}</td></tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.id} className="hover:bg-cream-50/20 transition-colors">
                        <td className="p-3 font-extrabold">{u.name ?? "-"}</td>
                        <td className="p-3 text-ink-600">{u.email ?? "-"}</td>
                        <td className="p-3">
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                            u.role === "ADMIN" ? "bg-purple-50 text-purple-800 border border-purple-200" :
                            u.role === "SELLER" ? "bg-blue-50 text-blue-800 border border-blue-200" :
                            "bg-cream-100 text-ink-700 border border-line"
                          }`}>{u.role}</span>
                        </td>
                        <td className="p-3 text-[10px] text-ink-600">{u.sellerId ?? "-"}</td>
                        <td className="p-3 text-ink-600">{new Date(u.createdAt).toLocaleDateString(dateLocale)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      case "orders":
        return (
          <div className="rounded-[28px] border border-line bg-white-soft p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-base font-extrabold text-brand-950">{t("dashboard.ordersTitle")}</h3>
              <p className="text-xs text-ink-600 mt-1">{t("dashboard.ordersDescription")} ({orders.length})</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-line/60 text-ink-700 font-bold uppercase tracking-wider">
                    <th className="p-3 font-bold">{t("dashboard.orderId")}</th>
                    <th className="p-3 font-bold">{t("dashboard.buyer")}</th>
                    <th className="p-3 font-bold">Status</th>
                    <th className="p-3 font-bold">{t("dashboard.total")}</th>
                    <th className="p-3 font-bold">Item</th>
                    <th className="p-3 font-bold">{t("dashboard.date")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/35 font-medium text-brand-950">
                  {orders.length === 0 ? (
                    <tr><td colSpan={6} className="p-6 text-center text-ink-600 font-bold">{t("dashboard.noAdminOrders")}</td></tr>
                  ) : (
                    orders.map((o) => (
                      <tr key={o.id} className="hover:bg-cream-50/20 transition-colors">
                        <td className="p-3 font-mono text-[10px] font-bold">{o.id}</td>
                        <td className="p-3 font-extrabold">{o.userName}</td>
                        <td className="p-3">
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                            o.status === "paid" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" :
                            o.status === "pending-payment" ? "bg-amber-50 text-amber-800 border border-amber-200" :
                            o.status === "fulfilled" ? "bg-blue-50 text-blue-800 border border-blue-200" :
                            "bg-cream-100 text-ink-700 border border-line"
                          }`}>{o.status}</span>
                        </td>
                        <td className="p-3 font-extrabold">Rp {(o.grandTotal).toLocaleString("id-ID")}</td>
                        <td className="p-3 text-ink-600">{o.itemCount}</td>
                        <td className="p-3 text-ink-600">{new Date(o.createdAt).toLocaleDateString(dateLocale)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      case "logs":
        return (
          <div className="rounded-[28px] border border-line bg-white-soft p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-base font-extrabold text-brand-950">{t("dashboard.auditLogTitle")}</h3>
              <p className="text-xs text-ink-600 mt-1">{t("dashboard.auditLogDescription")}</p>
            </div>
            <div className="space-y-4">
              {auditLogs.length === 0 ? (
                <div className="text-xs text-ink-500 py-4 text-center">{t("dashboard.noAuditLog")}</div>
              ) : (
                auditLogs.map((log) => {
                  const isReject = log.action.includes("REJECT") || log.action.includes("DELETE");
                  return (
                    <div key={log.id} className="flex gap-4 items-start text-xs pb-3 border-b border-line/35">
                      <div className={`p-2 border rounded-xl shrink-0 ${
                        isReject 
                          ? "bg-red-50 text-red-800 border-red-200" 
                          : "bg-emerald-50 text-emerald-800 border-emerald-200"
                      }`}>
                        {isReject ? <XCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                      </div>
                      <div className="space-y-0.5">
                        <p className="font-extrabold text-brand-950 uppercase">{log.action.replace(/_/g, " ")}</p>
                        <p className="text-ink-600 text-[11px] leading-relaxed">
                          {t("dashboard.target")}: <strong className="text-brand-950 font-bold">{log.target}</strong> (ID: {log.targetId})
                        </p>
                        {log.metadata && (
                          <pre className="text-[10px] text-ink-500 font-mono bg-cream-50/50 p-1.5 rounded-lg max-w-full overflow-x-auto mt-1 whitespace-pre-wrap leading-tight">
                            {log.metadata}
                          </pre>
                        )}
                        <span className="text-[10px] font-bold text-ink-500 block pt-1">
                          {new Date(log.createdAt).toLocaleString(dateLocale, {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      default:
        return <div className="text-sm font-semibold text-ink-600">{t("dashboard.pageNotFound")}</div>;
    }
  };

  const getSubTitle = () => {
    switch (activeTab) {
      case "overview":
        return t("dashboard.adminOverviewSubtitle");
      case "moderation":
        return t("dashboard.adminModerationSubtitle");
      case "logs":
        return t("dashboard.adminLogsSubtitle");
      default:
        return t("dashboard.adminDefaultSubtitle");
    }
  };

  const handleApprove = (id: string, notes: string) => {
    approveValidationAction(id, notes).then((res) => {
      if (res.ok) {
        setValidationItems(
          validationItems.map((item) =>
            item.id === id ? { ...item, status: "approved", notes: notes || item.notes } : item
          )
        );
      }
    }).catch((err) => {
      console.error(err);
    });
    setSelectedItem(null);
  };

  const handleReject = (id: string, notes: string) => {
    rejectValidationAction(id, notes).then((res) => {
      if (res.ok) {
        setValidationItems(
          validationItems.map((item) =>
            item.id === id ? { ...item, status: "rejected", notes: notes || item.notes } : item
          )
        );
      }
    }).catch((err) => {
      console.error(err);
    });
    setSelectedItem(null);
  };

  return (
    <DashboardShell>
      {/* 1. Static/Drawer Sidebar */}
      <DashboardSidebar
        brandName="Niloka Admin"
        navigation={navigation}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* 2. Right Pane: Topbar & Scrollable Content */}
      <div className="flex-1 h-full flex flex-col overflow-hidden">
        <DashboardTopbar
          title={navigation.find((item) => item.id === activeTab)?.label || "Dashboard"}
          subtitle={getSubTitle()}
          profileName={user?.name ?? "Admin"}
          profileRole={t("dashboard.officialValidator")}
          profileImage=""
          onMenuClick={() => setIsSidebarOpen(true)}
          backToUrl="/"
          backToLabel={t("dashboard.backToMarket")}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-5 lg:p-6">
          <div className="max-w-6xl mx-auto pb-12">
            {renderContent()}
          </div>
        </main>
      </div>

      {/* 3. Review Action Drawer */}
      <ReviewModal
        item={selectedItem}
        sellers={sellers}
        onClose={() => setSelectedItem(null)}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </DashboardShell>
  );
}
