import BotanicalSurface from "../components/BotanicalSurface";
﻿import {
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";

import { getDisplayPrice } from "../utils/popwoodApi";
import useDashboardData from "../hooks/useDashboardData";
import useMarketHistory from "../hooks/useMarketHistory";
import MarketHistoryChart from "../components/MarketHistoryChart";

function buildFallbackRates(primaryRate) {
  if (getDisplayPrice(primaryRate) === "Rate unavailable") return [];
  return [
    {
      id: "primary",
      wood_type: primaryRate.wood_type || "Poplar",
      market: primaryRate.market || "Poplar Market",
      display_price: getDisplayPrice(primaryRate),
      updated_label: primaryRate.updated_label || "Update time unavailable",
      status: "Published",
      icon: "trending-up-outline",
      tone: "green",
    },
  ];
}

function normalizeMarketRates(dashboardData) {
  const primaryRate = dashboardData.primary_rate;
  const apiRates = Array.isArray(dashboardData.market_rates)
    ? dashboardData.market_rates
    : [];

  if (!apiRates.length) {
    return buildFallbackRates(primaryRate);
  }

  return apiRates.map((item, index) => ({
    id: item.id || item.wood_type || String(index),
    wood_type: item.wood_type || item.title || "Wood",
    market: item.market || primaryRate.market || "Poplar Market",
    display_price: getDisplayPrice(item),
    updated_label:
      item.updated_label || primaryRate.updated_label || "Update time unavailable",
    status: item.status || "Published",
    icon: item.icon || "trending-up-outline",
    tone: item.tone || "green",
  }));
}

function getToneStyle(tone) {
  if (tone === "amber") {
    return styles.badgeAmber;
  }

  if (tone === "slate") {
    return styles.badgeSlate;
  }

  return styles.badgeGreen;
}

function getToneTextStyle(tone) {
  if (tone === "amber") {
    return styles.badgeTextAmber;
  }

  if (tone === "slate") {
    return styles.badgeTextSlate;
  }

  return styles.badgeTextGreen;
}

export default function MarketScreen() {
  const insets = useSafeAreaInsets();
  const { dashboardData, isLoading, isRefreshing, errorMessage: apiError, refresh } = useDashboardData();

  const primaryRate = dashboardData.primary_rate;
  const marketRates = useMemo(
    () => normalizeMarketRates(dashboardData),
    [dashboardData]
  );
  const history = useMarketHistory(primaryRate);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const pendingRefresh = useRef(null);
  const refreshAll = useCallback(() => {
    if (pendingRefresh.current) return pendingRefresh.current;
    setRefreshingAll(true);
    pendingRefresh.current = Promise.allSettled([refresh(), history.refresh()]).finally(() => {
      pendingRefresh.current = null;
      setRefreshingAll(false);
    });
    return pendingRefresh.current;
  }, [refresh, history.refresh]);

  return (
    <ScrollView
      style={styles.container}
      alwaysBounceVertical
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing || refreshingAll || history.isRefreshing}
          onRefresh={refreshAll}
          colors={["#14532d"]}
          tintColor="#14532d"
        />
      }
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 24,
        paddingBottom: 36 + insets.bottom,
      }}
      showsVerticalScrollIndicator={false}
    >
      {isLoading ? <ActivityIndicator color="#166534" size="small" /> : null}
      {apiError ? (
        <View style={styles.statusCard}>
          <Ionicons
            name="cloud-offline-outline"
            size={18}
            color="#92400e"
          />
          <Text style={styles.statusText}>
            {apiError}
          </Text>
        </View>
      ) : null}

      <BotanicalSurface style={styles.featureCard}>
        <Text style={styles.featureLabel}>
          Today's Market Rate
        </Text>
        <Text style={styles.featurePrice}>
          {getDisplayPrice(primaryRate)}
        </Text>
        <Text style={styles.featureMarket}>
          {(primaryRate.market || "Poplar Market") +
            (primaryRate.wood_type
              ? " - " + primaryRate.wood_type
              : "")}
        </Text>
      </BotanicalSurface>

      <MarketHistoryChart history={history} dashboardLoading={isLoading} />

      <Text style={styles.sectionTitle}>
        Live Rates
      </Text>

      {!isLoading && marketRates.length === 0 ? <Text style={styles.statusText}>No market rates available.</Text> : null}

      {marketRates.map((rate) => (
        <View
          key={rate.id}
          style={styles.rateCard}
        >
          <View style={styles.rateHeaderRow}>
            <View style={styles.rateTitleRow}>
              <View style={styles.rateIconWrap}>
                <Ionicons
                  name={rate.icon}
                  size={20}
                  color="#14532d"
                />
              </View>
              <View>
                <Text style={styles.woodName}>
                  {rate.wood_type}
                </Text>
                <Text style={styles.marketName}>
                  {rate.market}
                </Text>
              </View>
            </View>

            <View style={[styles.badge, getToneStyle(rate.tone)]}>
              <Text style={[styles.badgeText, getToneTextStyle(rate.tone)]}>
                {rate.status}
              </Text>
            </View>
          </View>

          <Text style={styles.ratePrice}>
            {rate.display_price}
          </Text>
        </View>
      ))}

      <View style={styles.noteCard}>
        <Ionicons
          name="information-circle-outline"
          size={20}
          color="#166534"
        />
        <Text style={styles.noteText}>
          Rates are published from the shared PopTree market feed.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },

  headerIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: "#dcfce7",
    alignItems: "center",
    justifyContent: "center",
  },

  headerTextWrap: {
    flex: 1,
    marginLeft: 14,
  },

  kicker: {
    color: "#166534",
    fontSize: 13,
    fontWeight: "700",
  },

  title: {
    color: "#111",
    fontSize: 30,
    fontWeight: "bold",
    marginTop: 2,
  },

  statusCard: {
    backgroundColor: "#fffbeb",
    borderColor: "#fde68a",
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },

  statusText: {
    color: "#92400e",
    marginLeft: 8,
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },

  featureCard: {
    backgroundColor: "#14532d",
    borderRadius: 22,
    padding: 24,
    marginBottom: 24,
  },

  featureLabel: {
    color: "#dcfce7",
    fontSize: 16,
    fontWeight: "600",
  },

  featurePrice: {
    color: "#fff",
    fontSize: 36,
    fontWeight: "bold",
    marginTop: 12,
  },

  featureMarket: {
    color: "#bbf7d0",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 10,
  },

  sectionTitle: {
    color: "#111",
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 14,
  },

  rateCard: {
    backgroundColor: "#fcfffb",
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#d7e6d6",
  },

  rateHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },

  rateTitleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 12,
  },

  rateIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: "#f0fdf4",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  woodName: {
    color: "#111",
    fontSize: 18,
    fontWeight: "700",
  },

  marketName: {
    color: "#666",
    marginTop: 4,
  },

  ratePrice: {
    color: "#14532d",
    fontSize: 28,
    fontWeight: "bold",
    marginTop: 16,
  },

  badge: {
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },

  badgeGreen: {
    backgroundColor: "#dcfce7",
  },

  badgeAmber: {
    backgroundColor: "#fef3c7",
  },

  badgeSlate: {
    backgroundColor: "#e2e8f0",
  },

  badgeText: {
    fontSize: 12,
    fontWeight: "700",
  },

  badgeTextGreen: {
    color: "#14532d",
  },

  badgeTextAmber: {
    color: "#92400e",
  },

  badgeTextSlate: {
    color: "#334155",
  },

  noteCard: {
    backgroundColor: "#ecfdf5",
    borderColor: "#bbf7d0",
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
    flexDirection: "row",
    alignItems: "flex-start",
  },

  noteText: {
    color: "#14532d",
    flex: 1,
    marginLeft: 10,
    lineHeight: 20,
    fontWeight: "600",
  },
});
