"use client";

import { useState } from "react";
import {
  Package,
  Search,
  Truck,
  CheckCircle,
  Clock,
  XCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  User,
  MapPin,
  CreditCard,
  History,
} from "lucide-react";
import {
  processOrderAction,
  shipOrderAction,
  getSellerOrderDetailAction,
} from "@/lib/actions/seller-order-actions";
import type { SellerOrderDetail } from "@/lib/actions/seller-order-actions";
import { formatRupiah } from "@/lib/formatters";
import { showToast } from "@/lib/toast";
import type { OrderTracking, OrderFulfillmentStatus } from "@/lib/contracts";
import { useLocale } from "@/context/locale-context";

type Props = {
  orders: OrderTracking[];
  onRefresh?: () => Promise<void>;
};

type FilterTab = "all" | "ready" | "shipped" | "delivered";

const paymentStatusColor: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  paid: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-800",
  expired: "bg-red-100 text-red-800",
};

function getFulfillmentStatus(order: OrderTracking): OrderFulfillmentStatus {
  if (order.fulfillments.length > 0) {
    return order.fulfillments[0].status;
  }
  if (order.paymentStatus === "paid") {
    return "ready-to-process";
  }
  return "pending-payment";
}

function StatusBadge({ status, label }: { status: string; label: string }) {
  const statusColor: Record<string, string> = {
    "pending-payment": "bg-amber-100 text-amber-800",
    "ready-to-process": "bg-blue-100 text-blue-800",
    processing: "bg-purple-100 text-purple-800",
    shipped: "bg-indigo-100 text-indigo-800",
    delivered: "bg-emerald-100 text-emerald-800",
    cancelled: "bg-red-100 text-red-800",
  };
  const color = statusColor[status];
  if (!color) return <span className="text-xs text-ink-500">{label}</span>;
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${color}`}>
      {label}
    </span>
  );
}

export function OrderManagement({ orders, onRefresh }: Props) {
  const { t, dateLocale } = useLocale();
  const [filter, setFilter] = useState<FilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [shipModal, setShipModal] = useState<{ open: boolean; orderId: string }>({
    open: false,
    orderId: "",
  });
  const [trackingInput, setTrackingInput] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());
  const [orderDetails, setOrderDetails] = useState<Record<string, SellerOrderDetail>>({});
  const [loadingDetails, setLoadingDetails] = useState<Set<string>>(new Set());

  const toggleExpand = async (orderId: string) => {
    setExpandedOrders((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });

    if (!orderDetails[orderId] && !loadingDetails.has(orderId)) {
      setLoadingDetails((prev) => new Set(prev).add(orderId));
      try {
        const detail = await getSellerOrderDetailAction(orderId);
        if (detail) {
          setOrderDetails((prev) => ({ ...prev, [orderId]: detail }));
        }
      } catch {
        showToast(t("dashboard.loadOrderDetailFailed"), "error");
      } finally {
        setLoadingDetails((prev) => {
          const next = new Set(prev);
          next.delete(orderId);
          return next;
        });
      }
    }
  };

  const filteredOrders = orders.filter((order) => {
    const status = getFulfillmentStatus(order);
    if (filter === "ready") return status === "ready-to-process" || status === "processing";
    if (filter === "shipped") return status === "shipped";
    if (filter === "delivered") return status === "delivered";
    return true;
  }).filter((order) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return order.id.toLowerCase().includes(q);
  });

  const handleProcess = async (orderId: string) => {
    setActionLoading(orderId);
    const res = await processOrderAction(orderId);
    setActionLoading(null);
    if (res.ok) {
      showToast(t("dashboard.orderProcessingToast"), "success");
      await onRefresh?.();
    } else {
      showToast(res.error ?? t("dashboard.processFailed"), "error");
    }
  };

  const handleShip = async () => {
    if (!trackingInput.trim()) {
      showToast(t("dashboard.trackingRequired"), "warning");
      return;
    }
    setActionLoading(shipModal.orderId);
    const res = await shipOrderAction(shipModal.orderId, trackingInput.trim());
    setActionLoading(null);
    setShipModal({ open: false, orderId: "" });
    setTrackingInput("");
    if (res.ok) {
      showToast(t("dashboard.orderShippedToast"), "success");
      await onRefresh?.();
    } else {
      showToast(res.error ?? t("dashboard.shipFailed"), "error");
    }
  };
  const filterLabel: Record<FilterTab, string> = {
    all: t("dashboard.all"),
    ready: t("dashboard.needsProcessing"),
    shipped: t("dashboard.shipped"),
    delivered: t("dashboard.completed"),
  };
  const statusLabel = (status: string) => {
    const labels: Record<string, string> = {
      "pending-payment": t("dashboard.waitingPayment"),
      "ready-to-process": t("dashboard.readyToProcess"),
      processing: t("dashboard.processingStatus"),
      shipped: t("dashboard.shipped"),
      delivered: t("dashboard.completed"),
      cancelled: t("dashboard.cancelled"),
    };
    return labels[status] ?? status;
  };
  const paymentStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: t("dashboard.waiting"),
      paid: t("dashboard.paid"),
      failed: t("dashboard.failed"),
      expired: t("dashboard.expired"),
    };
    return labels[status] ?? status;
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] border border-line bg-white-soft p-6 sm:p-8 space-y-6">
        <div>
          <h3 className="text-base font-extrabold text-brand-950">{t("dashboard.incomingOrders")}</h3>
          <p className="text-xs text-ink-600 mt-1">{t("dashboard.incomingOrdersDescription")}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex gap-1.5 flex-wrap">
            {(["all", "ready", "shipped", "delivered"] as FilterTab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                  filter === tab
                    ? "bg-brand-900 text-white-soft"
                    : "bg-cream-100 text-brand-950 hover:bg-cream-200"
                }`}
              >
                {filterLabel[tab]}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-600" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("dashboard.searchOrderId")}
              className="w-full pl-8 pr-3 py-1.5 rounded-full border border-line bg-cream-50 text-xs font-semibold outline-none focus:border-brand-900"
            />
          </div>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-[28px] border border-line bg-white-soft p-12 text-center space-y-3">
          <Package className="h-8 w-8 mx-auto text-ink-600/30" />
          <p className="text-sm font-bold text-ink-600">{t("dashboard.noOrder")}</p>
          <p className="text-xs text-ink-500">
            {filter === "all" ? t("dashboard.noIncomingOrder") : t("dashboard.noOrderWithStatus")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const fulfillmentStatus = getFulfillmentStatus(order);
            const isProcessing = fulfillmentStatus === "ready-to-process";
            const isShipped = fulfillmentStatus === "shipped";
            const isDelivered = fulfillmentStatus === "delivered";
            const isCancelled = fulfillmentStatus === "cancelled";
            const canProcess = isProcessing && actionLoading !== order.id;
            const canShip = isProcessing && actionLoading !== order.id;
            const isLoading = actionLoading === order.id;
            const isExpanded = expandedOrders.has(order.id);
            const detail = orderDetails[order.id];
            const isLoadingDetail = loadingDetails.has(order.id);

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-line bg-white-soft shadow-sm overflow-hidden"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleExpand(order.id)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleExpand(order.id); } }}
                  className="w-full text-left p-4 sm:p-5 space-y-3 cursor-pointer hover:bg-cream-50/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="font-mono text-xs font-bold text-brand-950 truncate">
                        {order.id}
                      </p>
                      <p className="text-[10px] text-ink-600 font-semibold">
                        {new Date(order.createdAt).toLocaleDateString(dateLocale, {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={fulfillmentStatus} label={statusLabel(fulfillmentStatus)} />
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-ink-600" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-ink-600" />
                      )}
                    </div>
                  </div>

                  <div className="divide-y divide-line/30 text-xs">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-brand-950 truncate">{item.name}</p>
                          <p className="text-[10px] text-ink-600">
                            {item.quantity} × {formatRupiah(item.unitPrice.amount)}
                          </p>
                        </div>
                        <span className="font-extrabold text-brand-900 ml-3 shrink-0">
                          {formatRupiah(item.subtotal.amount)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-line/30">
                    <span className="text-xs font-extrabold text-brand-950">
                      {t("dashboard.total")}: {formatRupiah(order.grandTotal.amount)}
                    </span>
                    <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                      {canProcess && (
                        <button
                          onClick={() => handleProcess(order.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-brand-900 text-white-soft text-[10px] font-bold hover:bg-brand-800 transition-colors cursor-pointer"
                        >
                          <Clock className="h-3 w-3" />
                          {t("dashboard.process")}
                        </button>
                      )}
                      {canShip && (
                        <button
                          onClick={() => setShipModal({ open: true, orderId: order.id })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-blue-600 text-white-soft text-[10px] font-bold hover:bg-blue-700 transition-colors cursor-pointer"
                        >
                          <Truck className="h-3 w-3" />
                          {t("dashboard.ship")}
                        </button>
                      )}
                      {isLoading && (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-cream-100 text-ink-600 text-[10px] font-bold">
                          <div className="size-3 animate-spin rounded-full border-2 border-ink-600 border-t-transparent" />
                          {t("dashboard.processing")}
                        </span>
                      )}
                      {isShipped && order.fulfillments[0]?.trackingNumber && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700">
                          <ExternalLink className="h-3 w-3" />
                          {order.fulfillments[0].trackingNumber}
                        </span>
                      )}
                      {isDelivered && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                          <CheckCircle className="h-3 w-3" />
                          {t("dashboard.delivered")}
                        </span>
                      )}
                      {isCancelled && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-700">
                          <XCircle className="h-3 w-3" />
                          {t("dashboard.cancelled")}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-line/40 bg-cream-50/50 px-4 sm:px-5 py-4 space-y-4 text-xs animate-in slide-in-from-top-2 duration-200">
                    {isLoadingDetail ? (
                      <div className="flex items-center gap-2 text-ink-600 py-2">
                        <div className="size-3 animate-spin rounded-full border-2 border-ink-600 border-t-transparent" />
                        {t("dashboard.loadingDetail")}
                      </div>
                    ) : detail ? (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-3">
                            <h4 className="font-extrabold text-brand-950 flex items-center gap-1.5">
                              <User className="h-3.5 w-3.5 text-brand-700" />
                              {t("dashboard.buyer")}
                            </h4>
                            <div className="bg-white-soft rounded-xl p-3 border border-line/40 space-y-1.5">
                              <p className="font-bold text-brand-950">{detail.buyer.name}</p>
                              <p className="text-ink-600">{detail.buyer.email}</p>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <h4 className="font-extrabold text-brand-950 flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-brand-700" />
                              {t("commerce.shippingAddress")}
                            </h4>
                            <div className="bg-white-soft rounded-xl p-3 border border-line/40 space-y-1.5">
                              <p className="font-bold text-brand-950">{detail.shipping.receiverName}</p>
                              <p className="text-ink-600">{detail.shipping.receiverPhone}</p>
                              <p className="text-ink-600">{detail.shipping.address}</p>
                              <p className="text-ink-600">
                                {detail.shipping.city}, {detail.shipping.province}
                              </p>
                              {detail.shipping.courierName && (
                                <p className="text-ink-600">
                                  {t("dashboard.courier")}: {detail.shipping.courierName} ({detail.shipping.courierCode})
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-3">
                            <h4 className="font-extrabold text-brand-950 flex items-center gap-1.5">
                              <CreditCard className="h-3.5 w-3.5 text-brand-700" />
                              {t("dashboard.payment")}
                            </h4>
                            <div className="bg-white-soft rounded-xl p-3 border border-line/40 space-y-1.5">
                              {detail.payments.map((p) => (
                                <div key={p.id} className="flex items-center justify-between">
                                  <span className="text-ink-600">{p.method ?? "—"}</span>
                                  <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold ${paymentStatusColor[p.status] ?? ""}`}>
                                    {paymentStatusLabel(p.status)}
                                  </span>
                                </div>
                              ))}
                              <div className="flex items-center justify-between pt-1 border-t border-line/30 font-bold text-brand-950">
                                <span>{t("dashboard.total")}</span>
                                <span>{formatRupiah(detail.grandTotalAmount)}</span>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <h4 className="font-extrabold text-brand-950 flex items-center gap-1.5">
                              <History className="h-3.5 w-3.5 text-brand-700" />
                              {t("dashboard.fulfillmentHistory")}
                            </h4>
                            <div className="bg-white-soft rounded-xl p-3 border border-line/40 space-y-2">
                              {detail.fulfillments.length === 0 ? (
                                <p className="text-ink-500">{t("dashboard.noShippingYet")}</p>
                              ) : (
                                detail.fulfillments.map((f) => (
                                  <div key={f.id} className="flex items-center justify-between">
                                    <div>
                                      <StatusBadge status={f.status} label={statusLabel(f.status)} />
                                      {f.trackingNumber && (
                                        <p className="text-[10px] text-indigo-700 font-semibold mt-1">
                                          {t("dashboard.trackingNumber")}: {f.trackingNumber}
                                        </p>
                                      )}
                                    </div>
                                    <span className="text-[10px] text-ink-500">
                                      {new Date(f.updatedAt).toLocaleDateString(dateLocale, {
                                        day: "numeric",
                                        month: "short",
                                      })}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="bg-white-soft rounded-xl p-3 border border-line/40">
                          <h4 className="font-extrabold text-brand-950 mb-2">{t("dashboard.costBreakdown")}</h4>
                          <div className="space-y-1 text-[11px]">
                            <div className="flex justify-between text-ink-600">
                              <span>Subtotal</span>
                              <span>{formatRupiah(detail.subtotalAmount)}</span>
                            </div>
                            <div className="flex justify-between text-ink-600">
                              <span>{t("dashboard.platformFee")}</span>
                              <span>{formatRupiah(detail.platformFeeAmount)}</span>
                            </div>
                            <div className="flex justify-between text-ink-600">
                              <span>{t("dashboard.shippingFee")}</span>
                              <span>{formatRupiah(detail.shippingEstimateAmount)}</span>
                            </div>
                            {detail.discountAmount > 0 && (
                              <div className="flex justify-between text-emerald-700">
                                <span>{t("dashboard.discount")}</span>
                                <span>-{formatRupiah(detail.discountAmount)}</span>
                              </div>
                            )}
                            <div className="flex justify-between font-extrabold text-brand-950 pt-1 border-t border-line/30">
                              <span>{t("dashboard.total")}</span>
                              <span>{formatRupiah(detail.grandTotalAmount)}</span>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <p className="text-ink-500 text-center py-2">{t("dashboard.detailUnavailable")}</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {shipModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white-soft rounded-3xl border border-line p-6 w-full max-w-sm mx-4 shadow-xl space-y-4">
            <h4 className="text-sm font-extrabold text-brand-950">{t("dashboard.shipOrder")}</h4>
            <p className="text-[11px] text-ink-600 font-semibold">
              {t("dashboard.trackingRequired")} {shipModal.orderId.slice(0, 12)}...
            </p>
            <input
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value)}
              placeholder={t("dashboard.trackingPlaceholder")}
              className="w-full px-4 py-2.5 rounded-full border border-line bg-cream-50 text-xs font-semibold outline-none focus:border-brand-900"
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => { setShipModal({ open: false, orderId: "" }); setTrackingInput(""); }}
                className="px-4 py-2 rounded-full border border-line text-[11px] font-bold text-ink-600 hover:bg-cream-100 transition-colors cursor-pointer"
              >
                {t("dashboard.cancel")}
              </button>
              <button
                onClick={handleShip}
                disabled={!trackingInput.trim()}
                className="px-4 py-2 rounded-full bg-blue-600 text-white-soft text-[11px] font-bold hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {t("dashboard.ship")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
