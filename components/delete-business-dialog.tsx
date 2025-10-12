"use client";

import { useState } from "react";

interface DeleteBusinessDialogProps {
  business: {
    id: string;
    name: string;
    version: number;
  };
  onConfirm: (businessId: string, version: number) => Promise<void>;
  onCancel: () => void;
}

export function DeleteBusinessDialog({
  business,
  onConfirm,
  onCancel,
}: DeleteBusinessDialogProps) {
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConfirmValid = confirmText === business.name;

  async function handleDelete() {
    if (!isConfirmValid) return;

    setLoading(true);
    setError(null);

    try {
      await onConfirm(business.id, business.version);
    } catch (err: any) {
      setError(err.message || "削除に失敗しました");
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
      onClick={onCancel}
    >
      <div
        style={{
          backgroundColor: "white",
          borderRadius: 8,
          padding: 24,
          maxWidth: 500,
          width: "90%",
          boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ margin: 0, marginBottom: 16, color: "#ef4444" }}>
          ⚠️ 事業を削除しますか？
        </h2>

        <div
          style={{
            backgroundColor: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: 6,
            padding: 16,
            marginBottom: 16,
          }}
        >
          <p style={{ margin: 0, marginBottom: 8, fontWeight: "bold" }}>
            この操作は取り消せません
          </p>
          <p style={{ margin: 0, fontSize: 14, color: "#666" }}>
            削除した事業は「削除済み事業」に保存され、後で復元できます。
          </p>
        </div>

        <div style={{ marginBottom: 16 }}>
          <p style={{ margin: 0, marginBottom: 8 }}>
            削除を確認するため、事業名を正確に入力してください：
          </p>
          <p
            style={{
              margin: 0,
              marginBottom: 8,
              fontWeight: "bold",
              fontSize: 18,
            }}
          >
            {business.name}
          </p>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="事業名を入力"
            disabled={loading}
            style={{
              width: "100%",
              padding: "8px 12px",
              border: "1px solid #ddd",
              borderRadius: 4,
              fontSize: 16,
              boxSizing: "border-box",
            }}
            autoFocus
          />
        </div>

        {error && (
          <div
            style={{
              backgroundColor: "#fef2f2",
              border: "1px solid #ef4444",
              borderRadius: 6,
              padding: 12,
              marginBottom: 16,
              color: "#dc2626",
            }}
          >
            {error}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button
            onClick={onCancel}
            disabled={loading}
            style={{
              padding: "8px 16px",
              border: "1px solid #ddd",
              borderRadius: 4,
              backgroundColor: "white",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.5 : 1,
            }}
          >
            キャンセル
          </button>
          <button
            onClick={handleDelete}
            disabled={!isConfirmValid || loading}
            style={{
              padding: "8px 16px",
              border: "none",
              borderRadius: 4,
              backgroundColor: isConfirmValid && !loading ? "#ef4444" : "#ccc",
              color: "white",
              cursor: isConfirmValid && !loading ? "pointer" : "not-allowed",
              fontWeight: "bold",
            }}
          >
            {loading ? "削除中..." : "削除する"}
          </button>
        </div>
      </div>
    </div>
  );
}
