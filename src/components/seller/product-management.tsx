"use client";

import { useState, useEffect } from "react";
import type { Product } from "@/lib/contracts";
import { showToast } from "@/lib/toast";
import { ProductTable } from "./product/product-table";
import { ProductDrawer } from "./product/product-drawer";
import { useAuth } from "@/context/auth-context";
import { saveProductAction, deleteProductAction } from "@/lib/actions/product-actions";
import { useLocale } from "@/context/locale-context";

type ProductManagementProps = {
  products: Product[];
};

export function ProductManagement({ products: initialProducts }: ProductManagementProps) {
  const { t } = useLocale();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [isEditing, setIsEditing] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Partial<Product> | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const { user } = useAuth();

  const currentSellerId = user?.sellerId ?? "";

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProducts(initialProducts);
  }, [initialProducts]);

  const itemsPerPage = 6;
  const sellerProducts = products.filter((p) => p.sellerId === currentSellerId);
  const totalPages = Math.ceil(sellerProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedProducts = sellerProducts.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    const handleCloseDrawers = () => {
      setIsEditing(false);
    };
    window.addEventListener("close-all-drawers", handleCloseDrawers);
    return () => window.removeEventListener("close-all-drawers", handleCloseDrawers);
  }, []);

  const handleOpenAdd = () => {
    if (!currentSellerId) {
      showToast(t("sellerPanel.noSellerProfile"), "error");
      return;
    }

    setActiveProduct({
      id: `prod-${Date.now()}`,
      slug: "",
      sellerId: currentSellerId,
      categoryId: "cat-atsiri-murni", // Default category to prevent empty category error
      name: "",
      shortDescription: "",
      price: { amount: 0, currency: "IDR" },
      originalPrice: { amount: 0, currency: "IDR" },
      stock: 10,
      status: "draft",
      form: "essential-oil",
      functions: ["relaxation"],
      tags: ["new-arrival"],
      image: { src: "", alt: "Product Cover" },
      gallery: [],
    });
    setIsEditing(true);
  };

  const handleOpenEdit = (product: Product) => {
    setActiveProduct({ ...product });
    setIsEditing(true);
  };

  const handleDelete = (id: string) => {
    deleteProductAction(id).then((res) => {
      if (res.ok) {
        const filtered = products.filter((p) => p.id !== id);
        setProducts(filtered);
        const filteredSellerProds = filtered.filter((p) => p.sellerId === currentSellerId);
        const newTotalPages = Math.ceil(filteredSellerProds.length / itemsPerPage);
        if (currentPage > newTotalPages && newTotalPages > 0) {
          setCurrentPage(newTotalPages);
        }
        showToast(t("sellerPanel.productDeleted"), "success");
      } else {
        showToast(res.message, "error");
      }
    }).catch((err) => {
      console.error(err);
      showToast(t("sellerPanel.productDeleteFailed"), "error");
    });
  };

  const handleSave = () => {
    if (!activeProduct?.name || !activeProduct?.price?.amount) {
      showToast(t("sellerPanel.productRequired"), "warning");
      return;
    }

    const updated = { ...activeProduct } as Product;
    if (!updated.slug) {
      updated.slug = updated.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    }

    saveProductAction(updated).then((res) => {
      if (res.ok) {
        if (products.some((p) => p.id === updated.id)) {
          setProducts(products.map((p) => (p.id === updated.id ? updated : p)));
        } else {
          setProducts([updated, ...products]);
          setCurrentPage(1);
        }
        setIsEditing(false);
        setActiveProduct(null);
        showToast(t("sellerPanel.productSaved"), "success");
      } else {
        showToast(res.message, "error");
      }
    }).catch((err) => {
      console.error(err);
      showToast(t("sellerPanel.productSaveFailed"), "error");
    });
  };

  return (
    <div className="space-y-8">
      <ProductTable
        products={paginatedProducts}
        viewMode={viewMode}
        setViewMode={setViewMode}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        totalPages={totalPages}
        startIndex={startIndex}
        itemsPerPage={itemsPerPage}
        onOpenAdd={handleOpenAdd}
        onOpenEdit={handleOpenEdit}
        onDelete={handleDelete}
      />

      <ProductDrawer
        isOpen={isEditing}
        onClose={() => setIsEditing(false)}
        activeProduct={activeProduct}
        setActiveProduct={setActiveProduct}
        onSave={handleSave}
        products={products}
      />
    </div>
  );
}
