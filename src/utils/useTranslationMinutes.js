import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/utils/auth/useUser";

export function useTranslationMinutes() {
  const { data: user } = useUser();
  const queryClient = useQueryClient();

  // Fetch user's current translation minutes with breakdown
  const {
    data: minuteData,
    isLoading: loadingMinutes,
    error,
    refetch: refetchMinutes,
  } = useQuery({
    queryKey: ["translationMinutes", user?.id],
    queryFn: async () => {
      if (!user?.id) return { minutes: 0, breakdown: {} };

      const response = await fetch("/api/user-minutes");
      if (!response.ok) {
        throw new Error("Failed to fetch translation minutes");
      }
      const data = await response.json();
      return data;
    },
    enabled: !!user?.id,
    staleTime: 30000, // 30 seconds
    cacheTime: 300000, // 5 minutes
  });

  // Mutation to deduct minutes after translation
  const deductMinutesMutation = useMutation({
    mutationFn: async ({
      minutesToDeduct,
      serviceType = "translation",
      translationId = null,
    }) => {
      const response = await fetch("/api/deduct-minutes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ minutesToDeduct, serviceType, translationId }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to deduct minutes");
      }

      return response.json();
    },
    onSuccess: (data) => {
      // Update the cache with new minutes count
      queryClient.setQueryData(["translationMinutes", user?.id], (oldData) => ({
        ...oldData,
        minutes: data.remainingMinutes,
      }));
    },
    onError: (error) => {
      console.error("Failed to deduct minutes:", error);
    },
  });

  const deductMinutes = (
    minutesToDeduct,
    serviceType = "translation",
    translationId = null,
  ) => {
    return deductMinutesMutation.mutateAsync({
      minutesToDeduct,
      serviceType,
      translationId,
    });
  };

  const hasMinutes = (requiredMinutes = 1) => {
    return (minuteData?.minutes || 0) >= requiredMinutes;
  };

  const getMinutesBreakdown = () => {
    return (
      minuteData?.breakdown || {
        freeTrialMinutes: 0,
        purchasedMinutes: 0,
        expiringSoonMinutes: 0,
      }
    );
  };

  return {
    minutes: minuteData?.minutes || 0,
    breakdown: getMinutesBreakdown(),
    loading: loadingMinutes,
    error,
    hasMinutes,
    deductMinutes,
    refetchMinutes,
    isDeducting: deductMinutesMutation.isLoading,
    // Helper methods
    hasFreeTrialMinutes: () =>
      (getMinutesBreakdown().freeTrialMinutes || 0) > 0,
    hasPurchasedMinutes: () =>
      (getMinutesBreakdown().purchasedMinutes || 0) > 0,
    hasExpiringSoonMinutes: () =>
      (getMinutesBreakdown().expiringSoonMinutes || 0) > 0,
  };
}

export default useTranslationMinutes;
