"use client";

import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import type { PaginatedResponse } from "@/lib/erp-types";

export function useEntityRecord<T extends { id: string }>(
  path: string,
  id: string,
  options: { getById?: boolean } = {},
) {
  const { getById = true } = options;

  return useQuery({
    queryKey: scopedKey([path, id, "record"]),
    queryFn: async (): Promise<T> => {
      if (getById) {
        try {
          return await api.get<T>(`${path}/${id}`);
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 404) throw error;
        }
      }
      const list = await api.get<PaginatedResponse<T>>(`${path}?limit=100`);
      const found = list.data.find((row) => row.id === id);
      if (!found) {
        throw new ApiError(404, "NOT_FOUND", "Data tidak ditemukan");
      }
      return found;
    },
    enabled: Boolean(id),
  });
}
