"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle, ShoppingCart, Ticket, Copy, Check, Store } from "lucide-react";
import { PriceDisplay } from "@/components/ui/price-display";
import { MapPinIcon, StarIcon } from "@/components/ui/icons";
import type { Product, Seller, Promo } from "@/lib/contracts";
import { useCart } from "@/context/cart-context";
import { useLocale } from "@/context/locale-context";

type ProductInfoProps = {
  product: Product;
  seller: Seller;
  promos?: Promo[];
};

export function ProductInfo({ product, seller, promos = [] }: ProductInfoProps) {
  const { addItem } = useCart();
  const router = useRouter();
  const { t } = useLocale();
  const [isAdded, setIsAdded] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleAddToCart = () => {
    addItem({
      kind: "product",
      productId: product.id,
      ampasListingId: null,
      quantity: 1,
      unitPrice: product.price,
    });
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
    }, 2000);
  };

  const handleBuyNow = () => {
    setIsBuyingNow(true);
    addItem({
      kind: "product",
      productId: product.id,
      ampasListingId: null,
      quantity: 1,
      unitPrice: product.price,
    }, true);
    setTimeout(() => {
      router.push("/checkout");
    }, 300);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };
  const tagLabels: Record<string, string> = {
    "best-seller": "Best Seller",
    "new-arrival": t("catalog.newArrival"),
    "nilam-passport": t("catalog.verifiedPassport"),
    "aroma-calm": "Aroma Calm",
    "limited-batch": "Limited Batch",
  };

  return (
    <div className="flex flex-col">
      {/* Badges */}
      {product.tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {product.tags.map((tag) => (
            <Badge key={tag} tone={tag === "best-seller" ? "gold" : "brand"}>
              {tagLabels[tag] ?? tag}
            </Badge>
          ))}
        </div>
      )}

      {/* Title */}
      <h1 className="mt-4 text-3xl font-bold leading-tight text-brand-950 sm:text-4xl">
        {product.name}
      </h1>

      {/* Price */}
      <div className="mt-3 flex items-baseline gap-3 flex-wrap">
        <span className="text-3xl font-extrabold text-brand-900">
          <PriceDisplay amount={product.price.amount} />
        </span>
        {product.originalPrice && product.originalPrice.amount > product.price.amount && (
          <>
            <span className="text-sm font-semibold text-ink-600/50 line-through">
              <PriceDisplay amount={product.originalPrice.amount} showTooltip={false} />
            </span>
            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 uppercase tracking-wider">
              {t("catalog.save")} {Math.round(((product.originalPrice.amount - product.price.amount) / product.originalPrice.amount) * 100)}%
            </span>
          </>
        )}
      </div>

      <hr className="my-6 border-line" />

      {/* Description */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-ink-600">
          {t("catalog.productDescription")}
        </h2>
        <p className="text-base leading-relaxed text-ink-800">
          {product.shortDescription}
        </p>
        <p className="text-sm leading-relaxed text-ink-600">
          {t("catalog.defaultDescription")}
        </p>
      </div>

      <hr className="my-6 border-line" />

      {/* Seller Panel */}
      <div className="rounded-2xl border border-line bg-white-soft p-4 sm:p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-brand-950">{t("catalog.seller")}</h3>
            <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
              <Link
                href={`/sellers/${seller.slug}`}
                className="text-base font-bold text-brand-900 hover:text-brand-700 hover:underline transition-colors"
              >
                {seller.displayName}
              </Link>
              {seller.verificationStatus === "verified" && (
                <Badge tone="brand" className="text-[10px] py-0 px-1.5 min-h-5 flex items-center font-bold">
                  {t("catalog.verified")}
                </Badge>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-600">
              <span className="flex items-center gap-1">
                <MapPinIcon className="h-3.5 w-3.5 text-brand-700" />
                {seller.location.city}, {seller.location.province}
              </span>
              <span className="capitalize">{t("catalog.sellerType")}: {seller.type}</span>
            </div>
            
            <div className="mt-4">
              <Link
                href={`/sellers/${seller.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-900 hover:text-white-soft border border-brand-900/30 rounded-xl px-3 py-2 bg-white hover:bg-brand-900 transition-all shadow-sm duration-200"
              >
                <Store className="h-3.5 w-3.5" />
                {t("catalog.visitStore")}
              </Link>
            </div>
          </div>

          <div className="flex flex-col items-end shrink-0 bg-cream-50/50 border border-line/40 rounded-xl p-2.5">
            <span className="flex items-center gap-1 text-sm font-black text-brand-950">
              <StarIcon className="h-4 w-4 text-gold-500" />
              {seller.ratingAverage.toFixed(1)}
            </span>
            <span className="mt-1 text-[10px] font-semibold text-ink-650">
              {seller.totalReviews} {t("catalog.reviews")}
            </span>
          </div>
        </div>
      </div>

      {/* Vouchers section */}
      {promos.length > 0 && (
        <div className="mt-6 rounded-2xl border border-line bg-cream-50/50 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Ticket className="h-4 w-4 text-brand-900" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-brand-950">
              {t("catalog.availableVouchers")}
            </h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {promos.map((promo) => (
              <div
                key={promo.id}
                className="relative flex items-center justify-between bg-white border-2 border-dashed border-emerald-600/20 rounded-2xl p-3.5 shadow-sm hover:border-emerald-600/40 transition-all duration-200"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 uppercase tracking-wider">
                      {promo.code}
                    </span>
                    {promo.type === "free-shipping" && (
                      <span className="text-[8.5px] font-bold text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 uppercase">
                        {t("catalog.freeShipping")}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-black text-brand-950 block pt-0.5">
                    {promo.type === "percentage" ? (
                      t("catalog.discountPercent").replace("{value}", String(promo.value))
                    ) : promo.type === "fixed-amount" ? (
                      <span className="flex items-center gap-0.5">
                        {t("catalog.discountAmount")} <PriceDisplay amount={promo.value} showTooltip={false} className="border-none p-0 font-black inline" />
                      </span>
                    ) : (
                      t("catalog.freeShipping")
                    )}
                  </span>
                  <span className="text-[9px] text-ink-600 block leading-tight">
                    {t("catalog.minSpend")} <PriceDisplay amount={promo.minSubtotal.amount} showTooltip={false} />
                  </span>
                </div>
                
                <div className="border-l-2 border-dashed border-line/70 pl-3.5 h-12 flex items-center shrink-0">
                  <button
                    onClick={() => handleCopyCode(promo.code)}
                    className="flex items-center justify-center h-8 px-3 rounded-xl bg-brand-900 hover:bg-brand-800 text-[10px] font-bold text-white-soft transition-all cursor-pointer shadow-sm hover:shadow hover:scale-[1.02] active:scale-[0.98]"
                  >
                    {copiedCode === promo.code ? (
                      <span className="flex items-center gap-1 text-[10px] font-bold">
                        <Check className="h-3 w-3 text-emerald-400" />
                        {t("catalog.copied")}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] font-bold">
                        <Copy className="h-3 w-3" />
                        {t("catalog.claim")}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row relative">
        <Button
          className="flex-1"
          size="md"
          disabled={isBuyingNow}
          onClick={handleBuyNow}
        >
          <ShoppingCart className="h-4 w-4" />
          {isBuyingNow ? t("catalog.processing") : t("catalog.buyNow")}
        </Button>
        <Button
          className={`flex-1 transition-all duration-300 ${
            isAdded ? "bg-emerald-700 hover:bg-emerald-600" : ""
          }`}
          size="md"
          variant="secondary"
          onClick={handleAddToCart}
        >
          {isAdded ? (
            <span className="flex items-center justify-center gap-1.5">
              <CheckCircle className="h-4 w-4" />
              {t("catalog.added")}
            </span>
          ) : (
            t("catalog.addToCart")
          )}
        </Button>
        <Link
          href={`/chat?sellerId=${product.sellerId}&productId=${product.id}`}
          className="flex-1"
        >
          <Button variant="secondary" className="w-full" size="md">
            {t("catalog.contactSeller")}
          </Button>
        </Link>
      </div>
    </div>
  );
}
