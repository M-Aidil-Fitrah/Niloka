"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  MessageSquare,
  LogOut,
  Briefcase,
  Shield,
  Package,
} from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { CartIcon, SearchIcon, UserIcon } from "@/components/ui/icons";
import nilokaLogo from "@/public/assets/logo/logo.png";
import { cn } from "@/lib/styles";
import { useCart } from "@/context/cart-context";
import { ChatService } from "@/lib/services/chat-service";
import { useAuth } from "@/context/auth-context";
import { searchProductPreviewAction } from "@/lib/actions/product-actions";
import type { SearchPreviewItem } from "@/lib/actions/product-actions";
import { useCurrency } from "@/context/currency-context";
import { useLocale } from "@/context/locale-context";
import { GlobalPreferencesSelector } from "@/components/ui/global-preferences-selector";

type NavItem = {
  labelKey: string;
  href: string;
};

const navItems: NavItem[] = [
  { labelKey: "nav.shop", href: "/products" },
  { labelKey: "nav.insight", href: "/artikel" },
  { labelKey: "nav.passport", href: "/passport" },
  { labelKey: "nav.ampas", href: "/ampas" },
  { labelKey: "nav.hub", href: "/nilam-hub" },
];

export function SiteNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [hasUnreadChats, setHasUnreadChats] = useState(false);
  const { user, logout } = useAuth();
  const searchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const [searchValue, setSearchValue] = useState("");
  const [searchResults, setSearchResults] = useState<SearchPreviewItem[]>([]);
  const [showSearchPreview, setShowSearchPreview] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const isLight = pathname !== "/";
  const { totalCount, openCartDrawer } = useCart();
  const { formatPrice } = useCurrency();
  const { t } = useLocale();

  const closeMenus = useCallback(() => {
    setIsMobileMenuOpen(false);
    setIsUserMenuOpen(false);
  }, []);

  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const value = searchValue.trim();
      if (value) {
        setShowSearchPreview(false);
        router.push(`/products?search=${encodeURIComponent(value)}`);
        closeMenus();
      }
    },
    [router, closeMenus, searchValue],
  );

  useEffect(() => {
    const checkUnread = async () => {
      try {
        const threads = await ChatService.getThreads();
        const hasUnread = threads.some((t) => t.unread || t.unreadCount > 0);
        setHasUnreadChats(hasUnread);
      } catch {
        // Silently fail — badge just won't show
      }
    };
    checkUnread();
    const id = setInterval(checkUnread, 30000);
    const onFocus = () => checkUnread();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsMobileMenuOpen(false);
        setIsUserMenuOpen(false);
        setShowSearchPreview(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const trimmed = searchValue.trim();
    if (trimmed.length < 2) {
      const id = setTimeout(() => {
        setSearchResults([]);
        setShowSearchPreview(false);
      }, 0);
      return () => clearTimeout(id);
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchProductPreviewAction(trimmed);
        setSearchResults(results);
        setShowSearchPreview(results.length > 0);
      } catch {
        setSearchResults([]);
        setShowSearchPreview(false);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchValue]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowSearchPreview(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="site-nav page-shell fixed inset-x-0 top-6 z-50">
      <div
        className={cn(
          "site-nav-surface grid min-h-16 grid-cols-[auto_1fr_auto] items-center gap-5 rounded-full border px-6 py-3 transition-all duration-300 sm:px-7",
          isLight
            ? "border-line/45 bg-white-soft/85 text-brand-950 shadow-md backdrop-blur-md"
            : "border-transparent bg-transparent text-white-soft",
        )}
      >
        <Link aria-label="NILOKA home" className="flex items-center" href="/">
          <Image
            alt="NILOKA"
            className={cn(
              "h-auto w-28 sm:w-32 transition-all duration-300",
              !isLight && "brightness-0 invert",
            )}
            priority
            width={128}
            height={32}
            sizes="(min-width: 640px) 128px, 112px"
            src={nilokaLogo}
          />
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center justify-center gap-7 text-sm font-bold lg:flex"
        >
          {navItems.map((item) => (
            <Link
              href={item.href}
              key={item.href}
              aria-current={
                pathname === item.href || pathname.startsWith(item.href + "/")
                  ? "page"
                  : undefined
              }
              className={cn(
                "transition-colors duration-200",
                isLight ? "hover:text-brand-700" : "hover:text-gold-500",
              )}
            >
              {t(item.labelKey)}
            </Link>
          ))}
        </nav>

        <div className="col-start-3 flex items-center justify-end gap-2">
          <div ref={searchContainerRef} className="relative hidden md:block">
            <form
              onSubmit={handleSearch}
              className={cn(
                "flex h-10 w-[min(28vw,360px)] items-center gap-2 rounded-full px-4 text-sm font-semibold shadow-sm transition-all duration-300",
                isLight
                  ? "bg-cream-100/70 border border-line/30 text-brand-950"
                  : "bg-white-soft text-ink-600",
              )}
            >
              <SearchIcon className="text-brand-700 shrink-0" />
              <label htmlFor="nav-search-desktop" className="sr-only">
                {t("nav.searchProduct")}
              </label>
              <input
                ref={searchRef}
                id="nav-search-desktop"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                onFocus={() => {
                  if (searchResults.length > 0) setShowSearchPreview(true);
                }}
                className={cn(
                  "w-full bg-transparent text-sm font-semibold outline-none",
                  isLight
                    ? "placeholder:text-ink-600/70"
                    : "placeholder:text-ink-600",
                )}
                placeholder={t("nav.searchPlaceholder")}
                type="search"
              />
            </form>

            {showSearchPreview && (
              <div className="absolute left-0 right-0 top-full mt-2 overflow-hidden rounded-2xl border border-line bg-white-soft shadow-xl z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="max-h-90 overflow-y-auto divide-y divide-line/40">
                  {searchResults.map((item) => (
                    <Link
                      key={item.id}
                      href={`/products/${item.slug}`}
                      onClick={() => {
                        setShowSearchPreview(false);
                        setSearchValue("");
                        closeMenus();
                      }}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-cream-50"
                    >
                      <div className="relative size-10 shrink-0 overflow-hidden rounded-xl bg-cream-50">
                        <Image
                          src={item.image.src}
                          alt={item.image.alt}
                          fill
                          className="object-cover"
                          sizes="40px"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-brand-950">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-ink-600 capitalize">
                          {item.form.replace("-", " ")}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-extrabold text-brand-900">
                        {formatPrice(item.price.amount)}
                      </span>
                    </Link>
                  ))}
                </div>
                <Link
                  href={`/products?search=${encodeURIComponent(searchValue)}`}
                  onClick={() => {
                    setShowSearchPreview(false);
                    closeMenus();
                  }}
                  className="block border-t border-line/40 px-4 py-2.5 text-center text-xs font-bold text-brand-700 transition-colors hover:bg-cream-50"
                >
                  {t("nav.seeAllResults")} &ldquo;{searchValue}&rdquo;
                </Link>
              </div>
            )}

            {isSearching && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <div className="size-4 animate-spin rounded-full border-2 border-brand-700 border-t-transparent" />
              </div>
            )}
          </div>

          <GlobalPreferencesSelector
            theme={isLight ? "light" : "dark"}
            className="mr-1 hidden lg:inline-block"
          />

          <Link
            href="/chat"
            aria-label={t("nav.openChat")}
            className={cn(
              "relative inline-flex size-10 items-center justify-center rounded-full border backdrop-blur transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500",
              isLight
                ? "border-line/60 bg-cream-100/55 text-brand-950 hover:bg-cream-100 hover:border-brand-700/40"
                : "border-white/30 bg-white/20 text-white-soft hover:bg-white/30",
            )}
            style={{ touchAction: "manipulation" }}
          >
            <MessageSquare className="h-[18px] w-[18px]" />
            {hasUnreadChats && (
              <span className="absolute top-0 right-0 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-brand-900 border border-white-soft animate-pulse" />
            )}
          </Link>

          <button
            onClick={openCartDrawer}
            aria-label={t("nav.openCart")}
            className={cn(
              "relative inline-flex size-10 items-center justify-center rounded-full border backdrop-blur transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 cursor-pointer",
              isLight
                ? "border-line/60 bg-cream-100/55 text-brand-950 hover:bg-cream-100 hover:border-brand-700/40"
                : "border-white/30 bg-white/20 text-white-soft hover:bg-white/30",
            )}
            style={{ touchAction: "manipulation" }}
          >
            <CartIcon />
            {totalCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-extrabold text-white-soft animate-in zoom-in duration-300">
                {totalCount}
              </span>
            )}
          </button>

          <div className="relative">
            <IconButton
              label={t("nav.openAccount")}
              theme={isLight ? "light" : "dark"}
              aria-expanded={isUserMenuOpen}
              aria-controls="user-menu-dropdown"
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            >
              <UserIcon />
            </IconButton>

            {isUserMenuOpen && (
              <div
                id="user-menu-dropdown"
                ref={userMenuRef}
                className="absolute right-0 mt-3 w-64 rounded-3xl border border-line bg-white text-brand-950 p-4 shadow-xl animate-in slide-in-from-top-2 duration-200 z-50"
              >
                {user ? (
                  <div className="space-y-3">
                    <div className="border-b border-line/40 pb-3">
                      <p className="text-xs font-extrabold text-gold-700 uppercase tracking-wider">
                        {user.role === "admin"
                          ? t("account.administrator")
                          : user.role === "seller"
                            ? t("account.seller")
                            : t("account.buyer")}
                      </p>
                      <p className="text-sm font-bold truncate mt-0.5">
                        {user.name}
                      </p>
                      <p className="text-[10px] text-ink-600 truncate mt-0.5">
                        {user.email}
                      </p>
                    </div>

                    <div className="flex flex-col gap-1.5 text-xs font-bold">
                      {user.role === "buyer" && (
                        <Link
                          href="/orders"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2 p-2.5 rounded-xl hover:bg-cream-100/50 transition-all"
                        >
                          <Package className="h-4 w-4 text-brand-700" />
                          {t("account.orders")}
                        </Link>
                      )}

                      {user.role === "seller" && (
                        <Link
                          href="/seller"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2 p-2.5 rounded-xl hover:bg-cream-100/50 transition-all"
                        >
                          <Briefcase className="h-4 w-4 text-brand-700" />
                          {t("account.sellerDashboard")}
                        </Link>
                      )}

                      {user.role === "admin" && (
                        <Link
                          href="/admin"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2 p-2.5 rounded-xl hover:bg-cream-100/50 transition-all"
                        >
                          <Shield className="h-4 w-4 text-brand-700" />
                          {t("account.adminPanel")}
                        </Link>
                      )}

                      {user.role !== "seller" && user.role !== "admin" && (
                        <Link
                          href="/apply-seller"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2 p-2.5 rounded-xl hover:bg-cream-100/50 transition-all"
                        >
                          <Briefcase className="h-4 w-4 text-brand-700" />
                          {t("account.applySeller")}
                        </Link>
                      )}

                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          logout();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl text-red-600 hover:bg-red-50 transition-all text-left w-full cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        {t("account.logout")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs font-bold text-ink-600">
                      {t("account.loginPrompt")}
                    </p>
                    <div className="flex flex-col gap-2">
                      <Link
                        href="/auth/login"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-full shadow-sm text-xs font-bold !text-white bg-brand-950 hover:bg-brand-900 transition-all"
                      >
                        {t("account.login")}
                      </Link>
                      <Link
                        href="/auth/register"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full flex justify-center py-2.5 px-4 border border-line rounded-full text-xs font-bold text-brand-950 bg-cream-50 hover:bg-cream-100 transition-all"
                      >
                        {t("account.register")}
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className={cn(
              "lg:hidden flex items-center justify-center h-10 w-10 rounded-full border transition-all cursor-pointer",
              isLight
                ? "border-line/45 bg-cream-100/70 text-brand-950 hover:bg-cream-200"
                : "border-white-soft/20 bg-white-soft/10 text-white-soft hover:bg-white-soft/20",
            )}
            aria-label={isMobileMenuOpen ? t("nav.closeMenu") : t("nav.openMenu")}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-menu-panel"
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div
          id="mobile-menu-panel"
          ref={mobileMenuRef}
          className="mt-2.5 lg:hidden rounded-3xl border border-line/60 bg-white-soft/95 backdrop-blur-md p-4 sm:p-5 shadow-lg space-y-4 animate-in slide-in-from-top-4 duration-200"
        >
          <nav className="flex flex-col gap-2.5 text-sm font-bold text-brand-950">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={cn(
                  "px-4 py-2.5 rounded-xl hover:bg-cream-100/50 transition-all duration-200",
                  pathname === item.href && "bg-cream-100 text-brand-900",
                )}
              >
                {t(item.labelKey)}
              </Link>
            ))}
          </nav>

          <div className="flex items-center justify-between px-4 py-2 border-t border-line/45 pt-4">
            <span className="text-xs font-bold text-ink-600">{t("nav.preferences")}</span>
            <GlobalPreferencesSelector theme="light" />
          </div>

          <div className="pt-3 border-t border-line/45 md:hidden">
            <form
              onSubmit={handleSearch}
              className="flex h-10 w-full items-center gap-2 rounded-full bg-cream-100/70 border border-line/30 px-4 text-xs font-semibold text-brand-950"
            >
              <SearchIcon className="text-brand-700 shrink-0" />
              <label htmlFor="nav-search-mobile" className="sr-only">
                {t("nav.searchProduct")}
              </label>
              <input
                ref={mobileSearchRef}
                id="nav-search-mobile"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className="w-full bg-transparent text-xs font-semibold outline-none placeholder:text-ink-600/70"
                placeholder={t("nav.searchPlaceholder")}
                type="search"
              />
            </form>
          </div>
        </div>
      )}
    </header>
  );
}
