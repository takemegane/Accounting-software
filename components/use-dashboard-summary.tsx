"use client";

import { useQuery } from "@tanstack/react-query";

import { useBusinessContext } from "@/components/business-provider";

export type DashboardSummary = {
  period: string;
  revenue: number;
  expense: number;
  cash: number;
  netIncome: number;
  recentEntriesCount: number;
  periods: {
    month: string;
    revenue: number;
    expense: number;
  }[];
  totals: {
    debit: number;
    credit: number;
  };
};

async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const response = await fetch("/api/dashboard/summary");
  if (!response.ok) {
    throw new Error("サマリーの取得に失敗しました");
  }
  return response.json();
}

export function useDashboardSummary() {
  const { businessId } = useBusinessContext();

  return useQuery<DashboardSummary>({
    queryKey: ["dashboard-summary", businessId],
    queryFn: fetchDashboardSummary,
    staleTime: 0,
    refetchOnMount: true,
    enabled: !!businessId,
  });
}
