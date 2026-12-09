import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { getFirebaseModules } from "../firebaseConfig";
import { defaultDashboardData, fetchPopWoodDashboard } from "../utils/popwoodApi";
import { dashboardOrders, dashboardStats } from "../utils/dashboardData";
import { createDashboardRefresh } from "../utils/dashboardRefresh";

export default function useDashboardData(role = null) {
  const controller = useMemo(() => createDashboardRefresh({
    role, getFirebase: getFirebaseModules, fetchDashboard: fetchPopWoodDashboard, initialData: defaultDashboardData,
  }), [role]);
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  useEffect(() => { controller.start(); return () => controller.dispose(); }, [controller]);
  useFocusEffect(useCallback(() => {
    controller.refresh({ refreshing: false });
  }, [controller]));
  const uid = state.profileStatus === "ready" ? state.user?.uid || "" : "";
  const orders = useMemo(() => dashboardOrders(state.records, uid), [state.records, uid]);
  const stats = useMemo(() => dashboardStats(state.records, orders, uid), [state.records, orders, uid]);
  const failedSources = [...new Set(Object.entries(state.errors).filter(([key]) => key !== "profile").map(([, value]) => value))];
  const errorMessage = [state.errors.profile, failedSources.length ?
    `Could not refresh: ${failedSources.join(", ")}. Check your connection and pull down to retry.` : ""].filter(Boolean).join(" ");
  return {
    ...state, orders, stats, currentUserId: uid, errorMessage,
    nurseries: state.records.nurseries || [],
    refresh: controller.refresh,
    metric: (value, ...keys) => keys.every((key) => state.loaded[key]) ? value : state.isLoading ? "..." : "--",
    profileState: {
      status: state.profileStatus,
      view: { displayName: (role === "Farmer" ? state.profile?.displayName : state.profile?.organizationName || state.profile?.displayName) || "Profile name unavailable" },
    },
  };
}
