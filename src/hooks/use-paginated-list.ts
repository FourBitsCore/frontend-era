"use client";

import { useQuery } from "@tanstack/react-query";
import { api, toQueryString } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import type { PaginatedResponse } from "@/lib/erp-types";

export interface UsePaginatedListOptions {
  path: string;
  params?: Record<string, string | number | boolean | null | undefined>;
  enabled?: boolean;
}

export function usePaginatedList<T>({
  path,
  params = {},
  enabled = true,
}: UsePaginatedListOptions) {
  const result = useQuery({
    queryKey: [...scopedKey([path]), params],
    queryFn: () =>
      api.get<PaginatedResponse<T>>(`${path}${toQueryString(params)}`),
    enabled,
    placeholderData: (previous) => previous,
  });

  return {
    rows: result.data?.data ?? [],
    meta: result.data?.meta,
    isPending: result.isPending,
    isFetching: result.isFetching,
    error: result.error,
    refetch: result.refetch,
  };
}