"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useBusinessContext } from "./business-provider";

type ArchivedBusiness = {
  id: string;
  name: string;
  role: string;
  deletedAt: string | null;
  deletedBy: string | null;
  version: number;
};

export function ArchivedBusinesses() {
  const queryClient = useQueryClient();
  const { businessId } = useBusinessContext();
  const [restoreSuccessMessage, setRestoreSuccessMessage] = useState<string | null>(null);

  const archivedQuery = useQuery<ArchivedBusiness[]>({
    queryKey: ["business", "archives", businessId],
    queryFn: async () => {
      const response = await fetch("/api/business/archives");
      if (!response.ok) {
        throw new Error("削除済み事業の取得に失敗しました");
      }
      return response.json();
    },
    enabled: !!businessId,
  });

  const restoreMutation = useMutation({
    mutationFn: async ({
      businessId,
      version,
    }: {
      businessId: string;
      version: number;
    }) => {
      const response = await fetch(`/api/business/${businessId}/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "事業の復元に失敗しました");
      }
      return data;
    },
    onSuccess: (data) => {
      setRestoreSuccessMessage(data.message || "事業を復元しました");
      // すべてのキャッシュを無効化
      queryClient.invalidateQueries();
      // アーカイブリストと事業リストを強制的に再取得
      queryClient.refetchQueries({ queryKey: ["business"] });
      queryClient.refetchQueries({ queryKey: ["business", "archives"] });

      // 成功メッセージを表示後、リロード
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    },
    onError: (error: any) => {
      if (error.message?.includes("再読み込み")) {
        window.location.reload();
      }
    },
  });

  if (archivedQuery.isLoading) {
    return <p>削除済み事業を読み込み中...</p>;
  }

  if (archivedQuery.isError) {
    return (
      <p style={{ color: "#ef4444" }}>削除済み事業の取得に失敗しました。</p>
    );
  }

  const archivedBusinesses = archivedQuery.data ?? [];

  if (archivedBusinesses.length === 0) {
    return (
      <div style={{ padding: "1rem", color: "#64748b", textAlign: "center" }}>
        削除済みの事業はありません
      </div>
    );
  }

  return (
    <>
      {restoreSuccessMessage && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            zIndex: 9999,
            padding: "1rem",
            backgroundColor: "#dcfce7",
            border: "1px solid #86efac",
            borderBottom: "2px solid #86efac",
            color: "#166534",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: "1rem",
            boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
          }}
        >
          <span style={{ fontWeight: 600 }}>{restoreSuccessMessage}</span>
          <button
            type="button"
            onClick={() => setRestoreSuccessMessage(null)}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "0.5rem",
              background: "#16a34a",
              color: "white",
              border: "none",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            OK
          </button>
        </div>
      )}
      <div style={{ display: "grid", gap: "0.75rem" }}>
      {archivedBusinesses.map((business) => (
        <div
          key={business.id}
          style={{
            padding: "1rem",
            border: "1px solid #e2e8f0",
            borderRadius: "0.5rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            backgroundColor: "#f8fafc",
          }}
        >
          <div>
            <div style={{ fontWeight: 600, marginBottom: "0.25rem" }}>
              {business.name}
            </div>
            <div style={{ fontSize: "0.85rem", color: "#64748b" }}>
              {business.deletedAt &&
                `削除日時: ${new Date(business.deletedAt).toLocaleString(
                  "ja-JP"
                )}`}
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <a
              href={`/api/business/${business.id}/export`}
              download
              style={{
                padding: "0.5rem 1rem",
                borderRadius: "0.5rem",
                background: "#2563eb",
                color: "white",
                border: "none",
                fontWeight: 600,
                cursor: "pointer",
                textDecoration: "none",
                display: "inline-block",
              }}
            >
              エクスポート
            </a>
            <button
              type="button"
              onClick={() =>
                restoreMutation.mutate({
                  businessId: business.id,
                  version: business.version,
                })
              }
              disabled={restoreMutation.isPending}
              style={{
                padding: "0.5rem 1rem",
                borderRadius: "0.5rem",
                background: "#16a34a",
                color: "white",
                border: "none",
                fontWeight: 600,
                cursor: restoreMutation.isPending ? "not-allowed" : "pointer",
                opacity: restoreMutation.isPending ? 0.5 : 1,
              }}
            >
              {restoreMutation.isPending ? "復元中..." : "復元"}
            </button>
          </div>
        </div>
      ))}
      {restoreMutation.isError && (
        <p style={{ color: "#ef4444", margin: 0 }}>
          {restoreMutation.error instanceof Error
            ? restoreMutation.error.message
            : "復元に失敗しました"}
        </p>
      )}
    </div>
    </>
  );
}
