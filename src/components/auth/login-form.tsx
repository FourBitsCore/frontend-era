"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Envelope, Key, SignIn, SpinnerGap, WarningOctagon } from "@phosphor-icons/react";
import { api, ApiError } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import type { LoginResponse, MeResponse } from "@/lib/api-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  const booted = useAuthStore((s) => s.booted);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated());
  const setSession = useAuthStore((s) => s.setSession);
  const setMe = useAuthStore((s) => s.setMe);
  const setBooted = useAuthStore((s) => s.setBooted);

  useEffect(() => {
    if (booted && isAuthenticated) {
      router.replace("/");
    }
  }, [booted, isAuthenticated, router]);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await api.post<LoginResponse>("/auth/login", { username, password });
      setSession(data);
      try {
        const me = await api.get<MeResponse>("/auth/me");
        setMe({
          user: me.user,
          companies: me.companies,
          roles: me.roles,
          permissions: me.permissions,
        });
      } catch {
        // /auth/me gagal: biarkan AuthBootstrap pada reload berikutnya yang mengisi.
      }
      setBooted(true);
      router.replace(next);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal masuk. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="username" className="text-sm font-medium text-foreground">
          Username
        </Label>
        <div className="relative">
          <Envelope
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            weight="light"
          />
          <Input
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
            className="h-11 pl-10"
            placeholder="admin"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="password" className="text-sm font-medium text-foreground">
          Password
        </Label>
        <div className="relative">
          <Key
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            weight="light"
          />
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            className="h-11 pl-10"
            placeholder="••••••••"
          />
        </div>
      </div>

      {error ? (
        <Alert variant="destructive" className="p-3">
          <WarningOctagon className="size-5" weight="fill" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Button
        type="submit"
        disabled={loading}
        className="mt-2 h-11 w-full rounded-lg"
      >
        {loading ? (
          <SpinnerGap className="size-4 animate-spin" weight="light" />
        ) : (
          <SignIn className="size-4" weight="light" />
        )}
        {loading ? "Memproses…" : "Masuk"}
      </Button>
    </form>
  );
}