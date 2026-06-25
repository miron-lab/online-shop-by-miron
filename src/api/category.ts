import { apiClient } from "./api";
import type { ApiResponce } from "./type"; // Импортируем общий тип ответа

export async function getCategories(): Promise<string[]> {
  const { data } = await apiClient.get<ApiResponce<string[]>>("/products/categories");
  return data.data;
}