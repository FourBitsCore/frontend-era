import { useAuthStore } from "@/stores/auth";

export function companyScopeKey(): (string | null)[] {
  return ["company", useAuthStore.getState().activeCompanyId];
}

export function scopedKey(parts: string[]): (string | null)[] {
  return [...companyScopeKey(), ...parts];
}