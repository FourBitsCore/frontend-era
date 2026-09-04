"use client";

import { useEffect } from "react";
import { api, refreshAccessToken } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import type { MeResponse } from "@/lib/api-types";

export function AuthBootstrap() {
  const setBooted = useAuthStore((s) => s.setBooted);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const state = useAuthStore.getState();
      if (!state.refreshToken) {
        if (!cancelled) setBooted(true);
        return;
      }

      if (!state.accessToken) {
        const refreshed = await refreshAccessToken();
        if (!refreshed) {
          if (!cancelled) setBooted(true);
          return;
        }
      }

      if (!state.activeCompanyId && state.companies.length > 0) {
        const fallback =
          state.companies.find((c) => c.isDefault)?.id ?? state.companies[0].id;
        useAuthStore.getState().setActiveCompany(fallback);
      }

      try {
        const me = await api.get<MeResponse>("/auth/me");
        if (!cancelled) {
          useAuthStore
            .getState()
            .setMe({
              user: me.user,
              companies: me.companies,
              roles: me.roles,
              permissions: me.permissions,
            });
        }
      } catch {
        useAuthStore.getState().clear();
      } finally {
        if (!cancelled) setBooted(true);
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [setBooted]);

  return null;
}