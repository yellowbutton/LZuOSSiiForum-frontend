import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { usePersistentState } from "./usePersistentState";

const PartitionContext = createContext(null);

function normalizeCategoryId(value) {
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? null : parsed;
  }
  if (value && typeof value === "object") {
    if (typeof value.id === "number") {
      return value.id;
    }
    if (typeof value.id === "string") {
      const parsed = Number(value.id);
      return Number.isNaN(parsed) ? null : parsed;
    }
  }
  return null;
}

export function getItemCategoryId(item) {
  if (!item || typeof item !== "object") {
    return null;
  }

  const direct =
    normalizeCategoryId(item.category) ??
    normalizeCategoryId(item.category_id) ??
    normalizeCategoryId(item.post_category) ??
    normalizeCategoryId(item.post_category_id);

  if (direct !== null) {
    return direct;
  }

  if (item.post && typeof item.post === "object") {
    return (
      normalizeCategoryId(item.post.category) ??
      normalizeCategoryId(item.post.category_id) ??
      normalizeCategoryId(item.post_category)
    );
  }

  return null;
}

export function PartitionProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = usePersistentState("ui:partition:selected", []);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api
      .categories()
      .then((data) => {
        if (mounted) {
          setCategories(Array.isArray(data) ? data : []);
        }
      })
      .catch(() => {
        if (mounted) {
          setCategories([]);
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (categories.length === 0) {
      return;
    }

    const validIds = new Set(categories.map((item) => item.id));
    setSelectedCategoryIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [categories]);

  const allSelected = selectedCategoryIds.length === 0;

  const toggleCategory = (categoryId) => {
    setSelectedCategoryIds((prev) => {
      const normalized = normalizeCategoryId(categoryId);
      if (normalized === null) {
        return prev;
      }
      return prev.includes(normalized) ? prev.filter((id) => id !== normalized) : [...prev, normalized];
    });
  };

  const selectAll = () => setSelectedCategoryIds([]);

  const matchesCategory = (itemOrCategoryId) => {
    if (allSelected) {
      return true;
    }

    const categoryId =
      typeof itemOrCategoryId === "number" || typeof itemOrCategoryId === "string"
        ? normalizeCategoryId(itemOrCategoryId)
        : getItemCategoryId(itemOrCategoryId);

    if (categoryId === null) {
      return false;
    }
    return selectedCategoryIds.includes(categoryId);
  };

  const filterByPartition = (items) => {
    if (!Array.isArray(items) || allSelected) {
      return Array.isArray(items) ? items : [];
    }
    return items.filter((item) => matchesCategory(item));
  };

  const value = useMemo(
    () => ({
      categories,
      loading,
      selectedCategoryIds,
      allSelected,
      toggleCategory,
      selectAll,
      matchesCategory,
      filterByPartition,
    }),
    [categories, loading, selectedCategoryIds, allSelected]
  );

  return <PartitionContext.Provider value={value}>{children}</PartitionContext.Provider>;
}

export function usePartitions() {
  const context = useContext(PartitionContext);
  if (!context) {
    throw new Error("usePartitions must be used within PartitionProvider");
  }
  return context;
}