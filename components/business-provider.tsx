"use client";

import { createContext, useContext, ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

type BusinessContextType = {
  businessId: string | undefined;
  businessName: string | undefined;
  isLoading: boolean;
};

const BusinessContext = createContext<BusinessContextType>({
  businessId: undefined,
  businessName: undefined,
  isLoading: true,
});

type BusinessResponse = {
  activeBusiness: { id: string; name: string; taxPreference: string };
  businesses: Array<{ id: string; name: string; role: string; isActive: boolean }>;
};

export function BusinessProvider({ children }: { children: ReactNode }) {
  const { data, isLoading } = useQuery<BusinessResponse>({
    queryKey: ["business"],
    queryFn: async () => {
      console.log('[DEBUG] BusinessProvider fetching business info');
      const response = await fetch("/api/business");
      if (!response.ok) {
        throw new Error("事業情報の取得に失敗しました");
      }
      const json = await response.json();
      console.log('[DEBUG] BusinessProvider response:', json);
      return json;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  console.log('[DEBUG] BusinessProvider render - businessId:', data?.activeBusiness?.id, 'isLoading:', isLoading);

  return (
    <BusinessContext.Provider
      value={{
        businessId: data?.activeBusiness?.id,
        businessName: data?.activeBusiness?.name,
        isLoading,
      }}
    >
      {children}
    </BusinessContext.Provider>
  );
}

export function useBusinessContext() {
  const context = useContext(BusinessContext);
  if (!context) {
    throw new Error("useBusinessContext must be used within BusinessProvider");
  }
  return context;
}
