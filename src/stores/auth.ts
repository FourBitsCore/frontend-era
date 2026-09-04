import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CompanySummary, UserInfo } from "@/lib/api-types";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: UserInfo | null;
  companies: CompanySummary[];
  activeCompanyId: string | null;
  roles: string[];
  permissions: string[];
  booted: boolean;
  setSession: (data: {
    accessToken: string;
    refreshToken: string;
    user: UserInfo;
    companies: CompanySummary[];
  }) => void;
  setMe: (data: {
    user: UserInfo;
    companies: CompanySummary[];
    roles: string[];
    permissions: string[];
  }) => void;
  setBooted: (booted: boolean) => void;
  setActiveCompany: (companyId: string) => void;
  isAuthenticated: () => boolean;
  hasPermission: (permission: string) => boolean;
  clear: () => void;
}

function defaultCompanyId(companies: CompanySummary[], current: string | null): string | null {
  if (companies.length === 0) return null;
  if (current && companies.some((c) => c.id === current)) return current;
  return companies.find((c) => c.isDefault)?.id ?? companies[0].id;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      companies: [],
      activeCompanyId: null,
      roles: [],
      permissions: [],
      booted: false,

      setSession: ({ accessToken, refreshToken, user, companies }) =>
        set((state) => ({
          accessToken,
          refreshToken,
          user,
          companies,
          activeCompanyId: defaultCompanyId(companies, state.activeCompanyId),
        })),

      setMe: ({ user, companies, roles, permissions }) =>
        set((state) => ({
          user,
          companies,
          roles,
          permissions,
          activeCompanyId: defaultCompanyId(companies, state.activeCompanyId),
        })),

      setBooted: (booted) => set({ booted }),

      setActiveCompany: (companyId) => set({ activeCompanyId: companyId }),

      isAuthenticated: () => Boolean(get().refreshToken),

      hasPermission: (permission) => {
        const { permissions } = get();
        return permissions.includes("*") || permissions.includes(permission);
      },

      clear: () =>
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          companies: [],
          activeCompanyId: null,
          roles: [],
          permissions: [],
          booted: false,
        }),
    }),
    {
      name: "erp-auth",
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        companies: state.companies,
        activeCompanyId: state.activeCompanyId,
        roles: state.roles,
        permissions: state.permissions,
      }),
    },
  ),
);