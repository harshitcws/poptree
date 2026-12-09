import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { createMarketHistoryController } from "../utils/marketHistory";
import { fetchMarketHistory } from "../utils/marketHistoryApi";

export default function useMarketHistory(primaryRate) {
  const market = primaryRate?.market?.trim() || "";
  const wood_type = primaryRate?.wood_type?.trim() || "";
  const enabled = Boolean(market && wood_type && primaryRate?.price !== null && primaryRate?.price !== undefined &&
    primaryRate?.price !== "" && primaryRate?.currency === "INR" && primaryRate?.unit?.toLowerCase() === "qtl");
  const controller = useMemo(() => createMarketHistoryController({
    fetchHistory: fetchMarketHistory, series: { market, wood_type }, enabled,
  }), [market, wood_type, enabled]);
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  useEffect(() => { controller.start(); return () => controller.dispose(); }, [controller]);
  useFocusEffect(useCallback(() => { controller.refresh({ refreshing: false }); }, [controller]));
  return { ...state, refresh: controller.refresh, selectPeriod: controller.selectPeriod };
}
