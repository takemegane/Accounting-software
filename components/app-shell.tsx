"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { SafeUserButton } from "@/components/safe-clerk";

const NAV_ITEMS = [
  { href: "/dashboard", label: "ダッシュボード" },
  { href: "/transactions", label: "取引" },
  { href: "/reports", label: "レポート" },
  { href: "/books", label: "帳簿" },
  { href: "/settings", label: "設定" },
] as const satisfies ReadonlyArray<{ href: `/${string}`; label: string }>;

type AppShellProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
};

type BusinessSummary = {
  id: string;
  name: string;
  role: string;
  isActive: boolean;
};

type BusinessResponse = {
  activeBusiness: { id: string; name: string; taxPreference: string };
  businesses: BusinessSummary[];
};

export function AppShell({ title, description, actions, children }: AppShellProps) {
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const { data: businessResponse } = useQuery<BusinessResponse | undefined>({
    queryKey: ["business"],
    queryFn: async () => {
      const response = await fetch("/api/business");
      if (!response.ok) {
        throw new Error("事業情報の取得に失敗しました");
      }
      return response.json();
    },
  });

  const switchBusinessMutation = useMutation({
    mutationFn: async (businessId: string) => {
      console.log('[DEBUG] AppShell - Switching business from:', activeBusiness?.id, 'to:', businessId);
      const response = await fetch("/api/business", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activeBusinessId: businessId }),
      });
      const data = await response.json();
      console.log('[DEBUG] AppShell - Business switch API response:', data);
      if (!response.ok) {
        throw new Error(data.message ?? "事業の切り替えに失敗しました");
      }
      return data;
    },
    onSuccess: async () => {
      console.log('[DEBUG] AppShell - Business switch success, clearing caches...');

      // React Queryのキャッシュを全て削除
      console.log('[DEBUG] AppShell - Clearing React Query cache...');
      queryClient.clear();
      console.log('[DEBUG] AppShell - React Query cache cleared');

      // Service Workerのキャッシュを全て削除
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        console.log('[DEBUG] AppShell - Cache names to delete:', cacheNames);
        await Promise.all(cacheNames.map(name => caches.delete(name)));
        console.log('[DEBUG] AppShell - All caches deleted');
      }
      // ページ全体をリロードして確実に切り替える
      console.log('[DEBUG] AppShell - Reloading page...');
      window.location.reload();
    },
  });

  const activeBusiness = businessResponse?.activeBusiness;
  const businesses = businessResponse?.businesses ?? [];
  const taxPrefLabel = activeBusiness?.taxPreference === "TAX_EXCLUSIVE" ? "税抜経理" : "税込経理";

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        gridTemplateColumns: "240px 1fr",
        background: "#f1f5f9",
      }}
    >
      <aside
        style={{
          background: "#2563eb",
          color: "white",
          display: "flex",
          flexDirection: "column",
          padding: "1.5rem 1.25rem",
        }}
      >
        <div style={{ marginBottom: "2rem" }}>
          <Link href="/dashboard" style={{ color: "white", fontSize: "1.25rem", fontWeight: 700, textDecoration: "none" }}>
            会計システム
          </Link>
          <div style={{ marginTop: "1rem" }}>
            <label style={{ fontSize: "0.75rem", color: "#e0e7ff", display: "block", marginBottom: "0.5rem" }}>
              事業
            </label>
            <select
              value={activeBusiness?.id ?? ""}
              onChange={(e) => switchBusinessMutation.mutate(e.target.value)}
              disabled={switchBusinessMutation.isPending}
              style={{
                width: "100%",
                padding: "0.75rem",
                fontSize: "1rem",
                fontWeight: 600,
                color: "#1e3a8a",
                backgroundColor: "white",
                border: "2px solid rgba(255, 255, 255, 0.3)",
                borderRadius: "0.5rem",
                cursor: "pointer",
                outline: "none",
              }}
            >
              {businesses.map((business) => (
                <option key={business.id} value={business.id}>
                  {business.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <nav style={{ display: "grid", gap: "0.5rem" }}>
          {NAV_ITEMS.map((item) => {
            const isActive = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  padding: "0.65rem 0.75rem",
                  borderRadius: "0.65rem",
                  background: isActive ? "rgba(255, 255, 255, 0.22)" : "rgba(255, 255, 255, 0.08)",
                  color: "#f8fafc",
                  fontWeight: isActive ? 600 : 500,
                  transition: "background 0.2s ease",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div style={{ marginTop: "auto", fontSize: "0.75rem", color: "#e0e7ff" }}>
          <p>会計年度開始月: 1月</p>
          <p>{taxPrefLabel}</p>
        </div>
      </aside>

      <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        <header
          style={{
            background: "white",
            padding: "1rem 1.5rem",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h1 style={{ fontSize: "1.5rem", margin: 0 }}>{title}</h1>
            {description && <p style={{ margin: "0.25rem 0 0", color: "#64748b" }}>{description}</p>}
          </div>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            {actions}
            <SafeUserButton afterSignOutUrl="/" />
          </div>
        </header>

        <main style={{ flex: 1, padding: "2rem", display: "grid", gap: "2rem" }}>{children}</main>
      </div>
    </div>
  );
}
