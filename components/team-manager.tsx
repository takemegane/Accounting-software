"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

type Member = {
  id: string;
  role: string;
  createdAt: string;
  user: {
    id: string;
    clerkUserId: string;
  };
};

type Invitation = {
  id: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  createdAt: string;
  invitationUrl?: string;
};

export function TeamManager() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [activeTab, setActiveTab] = useState<"members" | "invitations">("members");
  const [lastInvitationUrl, setLastInvitationUrl] = useState<string | null>(null);

  // Fetch members
  const { data: membersData } = useQuery<{ members: Member[] }>({
    queryKey: ["members"],
    queryFn: async () => {
      const res = await fetch("/api/members/list");
      if (!res.ok) throw new Error("メンバー一覧の取得に失敗しました");
      return res.json();
    },
  });

  // Fetch invitations
  const { data: invitationsData } = useQuery<{ invitations: Invitation[] }>({
    queryKey: ["invitations"],
    queryFn: async () => {
      const res = await fetch("/api/invitations/list");
      if (!res.ok) throw new Error("招待一覧の取得に失敗しました");
      return res.json();
    },
  });

  // Create invitation
  const createInvitationMutation = useMutation({
    mutationFn: async (data: { email: string; role: string }) => {
      const res = await fetch("/api/invitations/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "招待の作成に失敗しました");
      return result;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["invitations"] });
      setEmail("");
      setLastInvitationUrl(data.invitation.invitationUrl);
      setActiveTab("invitations");
    },
    onError: (error: Error) => {
      alert(error.message);
    },
  });

  // Revoke invitation
  const revokeInvitationMutation = useMutation({
    mutationFn: async (invitationId: string) => {
      const res = await fetch(`/api/invitations/${invitationId}/revoke`, {
        method: "POST",
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "招待の無効化に失敗しました");
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations"] });
      alert("招待を無効化しました");
    },
    onError: (error: Error) => {
      alert(error.message);
    },
  });

  // Remove member
  const removeMemberMutation = useMutation({
    mutationFn: async (memberId: string) => {
      const res = await fetch(`/api/members/${memberId}`, {
        method: "DELETE",
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "メンバーの削除に失敗しました");
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
      alert("メンバーを削除しました");
    },
    onError: (error: Error) => {
      alert(error.message);
    },
  });

  const handleCreateInvitation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      alert("メールアドレスを入力してください");
      return;
    }
    createInvitationMutation.mutate({ email, role });
  };

  const members = membersData?.members || [];
  const invitations = invitationsData?.invitations || [];

  return (
    <div style={{ display: "grid", gap: "2rem" }}>
      <div>
        <h2 style={{ fontSize: "1.5rem", fontWeight: 600, marginBottom: "1rem" }}>
          チーム管理
        </h2>
        <p style={{ color: "#64748b", marginBottom: "1.5rem" }}>
          事業のメンバーを管理し、新しいメンバーを招待します
        </p>
      </div>

      {/* Invite form */}
      <div
        style={{
          background: "white",
          padding: "1.5rem",
          borderRadius: "0.5rem",
          border: "1px solid #e2e8f0",
        }}
      >
        <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "1rem" }}>
          メンバーを招待
        </h3>
        <form onSubmit={handleCreateInvitation} style={{ display: "grid", gap: "1rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: "0.75rem" }}>
            <input
              type="email"
              placeholder="email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                padding: "0.5rem 0.75rem",
                border: "1px solid #e2e8f0",
                borderRadius: "0.375rem",
              }}
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              style={{
                padding: "0.5rem 0.75rem",
                border: "1px solid #e2e8f0",
                borderRadius: "0.375rem",
              }}
            >
              <option value="member">メンバー</option>
              <option value="admin">管理者</option>
              <option value="owner">オーナー</option>
            </select>
            <button
              type="submit"
              disabled={createInvitationMutation.isPending}
              style={{
                padding: "0.5rem 1.5rem",
                background: "#2563eb",
                color: "white",
                borderRadius: "0.375rem",
                border: "none",
                cursor: createInvitationMutation.isPending ? "not-allowed" : "pointer",
                opacity: createInvitationMutation.isPending ? 0.5 : 1,
              }}
            >
              {createInvitationMutation.isPending ? "送信中..." : "招待"}
            </button>
          </div>
        </form>
      </div>

      {/* Invitation URL Display */}
      {lastInvitationUrl && (
        <div
          style={{
            background: "#dbeafe",
            padding: "1.5rem",
            borderRadius: "0.5rem",
            border: "1px solid #3b82f6",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "0.5rem" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 600, color: "#1e40af" }}>
              招待URLが生成されました
            </h3>
            <button
              onClick={() => setLastInvitationUrl(null)}
              style={{
                background: "transparent",
                border: "none",
                color: "#1e40af",
                cursor: "pointer",
                fontSize: "1.25rem",
                padding: "0",
                lineHeight: 1,
              }}
            >
              ×
            </button>
          </div>
          <p style={{ color: "#1e40af", fontSize: "0.875rem", marginBottom: "1rem" }}>
            このURLを招待する相手に送信してください。デモモードではメールは送信されません。
          </p>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input
              type="text"
              value={lastInvitationUrl}
              readOnly
              style={{
                flex: 1,
                padding: "0.5rem 0.75rem",
                background: "white",
                border: "1px solid #3b82f6",
                borderRadius: "0.375rem",
                fontSize: "0.875rem",
                fontFamily: "monospace",
              }}
            />
            <button
              onClick={() => {
                navigator.clipboard.writeText(lastInvitationUrl);
                alert("URLをコピーしました");
              }}
              style={{
                padding: "0.5rem 1rem",
                background: "#2563eb",
                color: "white",
                border: "none",
                borderRadius: "0.375rem",
                cursor: "pointer",
                fontSize: "0.875rem",
                whiteSpace: "nowrap",
              }}
            >
              URLをコピー
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div style={{ borderBottom: "1px solid #e2e8f0" }}>
        <div style={{ display: "flex", gap: "2rem" }}>
          <button
            onClick={() => setActiveTab("members")}
            style={{
              padding: "0.75rem 0",
              border: "none",
              background: "none",
              borderBottom: activeTab === "members" ? "2px solid #2563eb" : "2px solid transparent",
              color: activeTab === "members" ? "#2563eb" : "#64748b",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            メンバー ({members.length})
          </button>
          <button
            onClick={() => setActiveTab("invitations")}
            style={{
              padding: "0.75rem 0",
              border: "none",
              background: "none",
              borderBottom: activeTab === "invitations" ? "2px solid #2563eb" : "2px solid transparent",
              color: activeTab === "invitations" ? "#2563eb" : "#64748b",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            招待 ({invitations.filter((i) => i.status === "PENDING").length})
          </button>
        </div>
      </div>

      {/* Members list */}
      {activeTab === "members" && (
        <div
          style={{
            background: "white",
            borderRadius: "0.5rem",
            border: "1px solid #e2e8f0",
          }}
        >
          {members.length === 0 ? (
            <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
              メンバーがいません
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
                  <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontWeight: 600 }}>
                    ユーザーID
                  </th>
                  <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontWeight: 600 }}>
                    ロール
                  </th>
                  <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontWeight: 600 }}>
                    参加日
                  </th>
                  <th style={{ padding: "0.75rem 1rem", textAlign: "right", fontWeight: 600 }}>
                    アクション
                  </th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "0.75rem 1rem" }}>{member.user.clerkUserId}</td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span
                        style={{
                          padding: "0.25rem 0.75rem",
                          borderRadius: "9999px",
                          fontSize: "0.875rem",
                          background: member.role === "owner" ? "#dbeafe" : "#f1f5f9",
                          color: member.role === "owner" ? "#1e40af" : "#475569",
                        }}
                      >
                        {member.role}
                      </span>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", color: "#64748b" }}>
                      {new Date(member.createdAt).toLocaleDateString("ja-JP")}
                    </td>
                    <td style={{ padding: "0.75rem 1rem", textAlign: "right" }}>
                      {member.role !== "owner" && (
                        <button
                          onClick={() => {
                            if (confirm("このメンバーを削除しますか？")) {
                              removeMemberMutation.mutate(member.id);
                            }
                          }}
                          style={{
                            padding: "0.375rem 0.75rem",
                            background: "#fee2e2",
                            color: "#991b1b",
                            border: "none",
                            borderRadius: "0.375rem",
                            cursor: "pointer",
                            fontSize: "0.875rem",
                          }}
                        >
                          削除
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Invitations list */}
      {activeTab === "invitations" && (
        <div
          style={{
            background: "white",
            borderRadius: "0.5rem",
            border: "1px solid #e2e8f0",
          }}
        >
          {invitations.length === 0 ? (
            <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
              招待がありません
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
                  <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontWeight: 600 }}>
                    メールアドレス
                  </th>
                  <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontWeight: 600 }}>
                    ロール
                  </th>
                  <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontWeight: 600 }}>
                    ステータス
                  </th>
                  <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontWeight: 600 }}>
                    有効期限
                  </th>
                  <th style={{ padding: "0.75rem 1rem", textAlign: "right", fontWeight: 600 }}>
                    アクション
                  </th>
                </tr>
              </thead>
              <tbody>
                {invitations.map((invitation) => (
                  <tr key={invitation.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "0.75rem 1rem" }}>{invitation.email}</td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span
                        style={{
                          padding: "0.25rem 0.75rem",
                          borderRadius: "9999px",
                          fontSize: "0.875rem",
                          background: "#f1f5f9",
                          color: "#475569",
                        }}
                      >
                        {invitation.role}
                      </span>
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span
                        style={{
                          padding: "0.25rem 0.75rem",
                          borderRadius: "9999px",
                          fontSize: "0.875rem",
                          background:
                            invitation.status === "PENDING"
                              ? "#fef3c7"
                              : invitation.status === "ACCEPTED"
                              ? "#d1fae5"
                              : "#fee2e2",
                          color:
                            invitation.status === "PENDING"
                              ? "#92400e"
                              : invitation.status === "ACCEPTED"
                              ? "#065f46"
                              : "#991b1b",
                        }}
                      >
                        {invitation.status === "PENDING"
                          ? "保留中"
                          : invitation.status === "ACCEPTED"
                          ? "承認済み"
                          : "無効"}
                      </span>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", color: "#64748b" }}>
                      {new Date(invitation.expiresAt).toLocaleDateString("ja-JP")}
                    </td>
                    <td style={{ padding: "0.75rem 1rem", textAlign: "right" }}>
                      {invitation.status === "PENDING" && (
                        <button
                          onClick={() => {
                            if (confirm("この招待を無効化しますか？")) {
                              revokeInvitationMutation.mutate(invitation.id);
                            }
                          }}
                          style={{
                            padding: "0.375rem 0.75rem",
                            background: "#fee2e2",
                            color: "#991b1b",
                            border: "none",
                            borderRadius: "0.375rem",
                            cursor: "pointer",
                            fontSize: "0.875rem",
                          }}
                        >
                          無効化
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
