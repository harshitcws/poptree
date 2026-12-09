import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LineChart } from "react-native-chart-kit";
import { MARKET_HISTORY_PERIODS, formatHistoryDate, formatHistoryRate } from "../utils/marketHistory";

export default function MarketHistoryChart({ history, dashboardLoading = false }) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(null);
  const points = history.data?.points || [];
  useEffect(() => setSelected(null), [history.data, history.period]);
  const chartData = useMemo(() => {
    const count = width < 380 ? 3 : 5;
    const indexes = new Set(Array.from({ length: count }, (_, i) => Math.round(i * (points.length - 1) / (count - 1))));
    return { labels: points.map((point, index) => indexes.has(index) ? formatHistoryDate(point.time) : ""),
      datasets: [{ data: points.map((point) => point.price), strokeWidth: 2 }] };
  }, [history.data, width]);
  const loading = dashboardLoading || history.isLoading;
  const canShowChart = points.length > 0 && width > 0;
  const chosen = selected === null ? null : points[selected];
  const selectedIndex = selected === null ? points.length - 1 : selected;
  const selectedPoint = chosen || points[points.length - 1];
  const resolution = { day: "Daily close", week: "Weekly close", month: "Monthly close" }[history.data?.resolution];
  const periodStats = useMemo(() => {
    if (!points.length) return null;
    const prices = points.map((point) => point.price);
    const first = prices[0];
    const latest = prices[prices.length - 1];
    const change = latest - first;
    return {
      change,
      percent: first ? (change / first) * 100 : 0,
      low: Math.min(...prices),
      high: Math.max(...prices),
    };
  }, [points]);

  return (
    <View style={styles.section} testID="market-history-section">
      <View style={styles.headingRow}>
        <Text style={styles.heading}>Historical Market Rates</Text>
        {history.isRefreshing && !loading ? <ActivityIndicator color="#166534" size="small" accessibilityLabel="Refreshing market history" /> : null}
      </View>
      <View style={styles.periods} accessibilityRole="radiogroup">
        {MARKET_HISTORY_PERIODS.map((period) => (
          <TouchableOpacity key={period.id} accessibilityRole="radio" accessibilityLabel={period.label}
            aria-checked={history.period === period.id}
            accessibilityState={{ checked: history.period === period.id }}
            onPress={() => history.selectPeriod(period.id)} style={[styles.period, history.period === period.id && styles.periodSelected]}>
            <Text style={[styles.periodText, history.period === period.id && styles.periodTextSelected]}>{period.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.chartFrame} onLayout={(event) => setWidth(Math.floor(event.nativeEvent.layout.width))}>
        <Text style={styles.axisTitle}>Market rate (Rs/Qtl)</Text>
        {history.error ? (
          <View style={styles.errorRow} accessibilityLiveRegion="polite">
            <Text style={styles.errorText}>{history.error}{points.length ? " Showing previously loaded observations." : ""}</Text>
            <TouchableOpacity onPress={() => history.refresh()} accessibilityRole="button" accessibilityLabel="Retry market history" style={styles.retry}>
              <Ionicons name="refresh-outline" size={20} color="#14532d" />
            </TouchableOpacity>
          </View>
        ) : null}
        {loading && !points.length ? (
          <View style={styles.state}><ActivityIndicator color="#166534" /><Text style={styles.stateText}>Loading market history...</Text></View>
        ) : !history.enabled ? (
          <View style={styles.state}><Ionicons name="analytics-outline" size={28} color="#6b7280" /><Text style={styles.stateText}>An INR/Qtl market must be available before history can be loaded.</Text></View>
        ) : !history.error && !points.length ? (
          <View style={styles.state}><Ionicons name="analytics-outline" size={28} color="#6b7280" /><Text style={styles.stateText}>No published rates for this period.</Text></View>
        ) : null}
        {canShowChart ? (
          <>
            <View style={styles.tooltip} accessibilityLiveRegion="polite" testID="market-rate-tooltip">
              <View style={styles.tooltipDetails}>
              <Text style={styles.tooltipDate}>{formatHistoryDate(selectedPoint.time, true)}{selectedPoint.is_demo ? " | Simulated" : selectedPoint.source === "current_rate" ? " | Current rate" : ""}</Text>
              <Text style={styles.tooltipPrice}>{formatHistoryRate((chosen || points[points.length - 1]).price)}</Text>
              </View>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Previous rate" disabled={selectedIndex <= 0}
                onPress={() => setSelected(Math.max(0, selectedIndex - 1))} style={styles.retry}>
                <Ionicons name="chevron-back" size={20} color={selectedIndex <= 0 ? "#d1d5db" : "#14532d"} />
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Next rate" disabled={selectedIndex >= points.length - 1}
                onPress={() => setSelected(Math.min(points.length - 1, selectedIndex + 1))} style={styles.retry}>
                <Ionicons name="chevron-forward" size={20} color={selectedIndex >= points.length - 1 ? "#d1d5db" : "#14532d"} />
              </TouchableOpacity>
            </View>
            <View style={styles.summaryRow}>
              <View style={styles.summaryCell}>
                <Text style={styles.summaryLabel}>Period change</Text>
                <View style={styles.changeRow}>
                  <Ionicons name={periodStats.change >= 0 ? "trending-up" : "trending-down"} size={17} color={periodStats.change >= 0 ? "#15803d" : "#b91c1c"} />
                  <Text style={[styles.changeValue, periodStats.change < 0 && styles.changeDown]}>
                    {periodStats.change > 0 ? "+" : ""}{periodStats.percent.toFixed(1)}%
                  </Text>
                </View>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryCell}>
                <Text style={styles.summaryLabel}>Range low / high (Rs/Qtl)</Text>
                <Text style={styles.rangeValue}>{periodStats.low.toLocaleString("en-IN")} – {periodStats.high.toLocaleString("en-IN")}</Text>
              </View>
            </View>
            <LineChart data={chartData} width={width} height={240} bezier withShadow={false}
              withVerticalLines={false} withOuterLines={false} segments={4}
              onDataPointClick={({ index }) => setSelected(index)}
              getDotProps={(_, index) => ({ r: index === selectedIndex ? 5 : 3, strokeWidth: index === selectedIndex ? 2 : 0, stroke: "#14532d", fill: index === selectedIndex ? "#fff" : "#166534" })}
              formatYLabel={(value) => Number(value).toLocaleString("en-IN", Number(value) < 100000
                ? { maximumFractionDigits: 4 } : { notation: "compact", maximumFractionDigits: 2 })}
              chartConfig={{ backgroundGradientFrom: "#fff", backgroundGradientTo: "#fff", decimalPlaces: 4,
                color: () => "#166534", labelColor: () => "#6b7280", propsForLabels: { fontSize: 9 }, propsForVerticalLabels: { textAnchor: "end" },
                propsForBackgroundLines: { stroke: "#e5e7eb", strokeDasharray: "4 4" }, propsForDots: { r: "3" } }}
              style={styles.chart} />
            <Text style={styles.xAxisTitle}>Date (UTC)</Text>
            <View style={styles.footer}>
              <Text style={styles.meta}>{history.data?.contains_simulated ? "Demo history | " : ""}{resolution}</Text>
              <Text style={styles.meta}>{points.length} {points.length === 1 ? "observation" : "observations"}</Text>
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 24 },
  headingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 14 },
  heading: { flex: 1, color: "#111", fontSize: 20, fontWeight: "700" },
  periods: { flexDirection: "row", flexWrap: "wrap", backgroundColor: "#e5e7eb", padding: 3, borderRadius: 8, marginBottom: 12 },
  period: { flex: 1, minWidth: 58, minHeight: 44, justifyContent: "center", alignItems: "center", paddingHorizontal: 3, paddingVertical: 6, borderRadius: 6 },
  periodSelected: { backgroundColor: "#14532d" },
  periodText: { fontSize: 12, fontWeight: "600", color: "#4b5563", textAlign: "center" },
  periodTextSelected: { color: "#fff" },
  chartFrame: { backgroundColor: "#fff", borderRadius: 18, overflow: "hidden", minHeight: 260, borderWidth: 1, borderColor: "#e5e7eb" },
  chart: { paddingRight: 54, paddingTop: 4 },
  axisTitle: { fontSize: 12, fontWeight: "600", color: "#4b5563", marginHorizontal: 14, marginTop: 14, marginBottom: 6 },
  xAxisTitle: { fontSize: 11, color: "#6b7280", textAlign: "center", marginTop: -10, marginBottom: 12 },
  state: { minHeight: 220, padding: 24, gap: 12, justifyContent: "center", alignItems: "center" },
  stateText: { color: "#6b7280", fontSize: 14, lineHeight: 21, textAlign: "center" },
  errorRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#fffbeb", margin: 12, paddingLeft: 10, borderRadius: 6 },
  errorText: { flex: 1, color: "#92400e", fontSize: 13, lineHeight: 19, paddingVertical: 10 },
  retry: { width: 44, minHeight: 44, justifyContent: "center", alignItems: "center" },
  tooltip: { minHeight: 76, marginHorizontal: 16, flexDirection: "row", alignItems: "center", marginBottom: 6 },
  tooltipDetails: { flex: 1, minWidth: 0 },
  tooltipDate: { fontSize: 12, color: "#6b7280" },
  tooltipPrice: { fontSize: 18, lineHeight: 26, fontWeight: "700", color: "#14532d" },
  summaryRow: { flexDirection: "row", alignItems: "center", marginHorizontal: 16, marginBottom: 12, borderRadius: 12, padding: 12, backgroundColor: "#f0fdf4" },
  summaryCell: { flex: 1, minWidth: 0 },
  summaryDivider: { width: 1, height: 34, marginHorizontal: 12, backgroundColor: "#bbf7d0" },
  summaryLabel: { fontSize: 10, color: "#64748b", fontWeight: "600", marginBottom: 4 },
  changeRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  changeValue: { color: "#15803d", fontSize: 14, fontWeight: "700" },
  changeDown: { color: "#b91c1c" },
  rangeValue: { color: "#14532d", fontSize: 12, fontWeight: "700" },
  footer: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 8, borderTopWidth: 1, borderTopColor: "#f3f4f6", padding: 14 },
  meta: { fontSize: 12, color: "#6b7280" },
});
