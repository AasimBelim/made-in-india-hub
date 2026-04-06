import { useEffect, useState, useCallback } from "react";
import { getAllAttributesApi } from "../api/productAttributes.api";
import type { ProductAttribute } from "../types/productAttributes.types";

export const useProductAttributes = () => {
  const [attributes, setAttributes] = useState<ProductAttribute[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchAttributes = useCallback(async () => {
    try {
      setLoading(true);

      const res = await getAllAttributesApi();

      const attrs = Array.isArray(res.data)
        ? res.data
        : res.data?.attributes || res.data?.data || [];

      setAttributes(attrs);

    } catch {
      setAttributes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAttributes();
  }, [fetchAttributes]);

  return { attributes, loading, refetch: fetchAttributes };
};