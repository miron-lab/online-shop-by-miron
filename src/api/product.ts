import { apiClient } from "./api";
import type { ApiResponce, ProductItem } from "./type";

export async function getAllProducts(query?: string, category?: string): Promise<ProductItem[]> {
  const { data } = await apiClient.get<ApiResponce<ProductItem[]>>("/products", {
    params: {
      q: query,
      category: category
    }
  });
  return data.data;
}

export async function getCategories(): Promise<string[]> {
  const { data } = await apiClient.get<ApiResponce<string[]>>("/products/categories");
  return data.data;
}






