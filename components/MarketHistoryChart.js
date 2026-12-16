import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";
import { MARKET_HISTORY_PERIODS, formatHistoryDate, formatHistoryRate } from "../utils/marketHistory";

export default function MarketHistoryChart({ history, dashboardLoading = false }) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(null);
  const points = history.data?.points || [];
  useEffect(() => setSelected(null), [history.data, history.period]);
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
            <ReadableRatePlot points={points} width={Math.max(180, width - 24)}
              selectedIndex={selectedIndex} onSelect={setSelected} />
            <Text style={styles.chartHint}>Tap the graph or use the arrows to inspect a rate.</Text>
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

function ReadableRatePlot({ points, width, selectedIndex, onSelect }) {
  const height = 218;
  const left = 58, right = width - 14, top = 14, bottom = 174;
  const prices = points.map((point) => point.price);
  const low = Math.min(...prices), high = Math.max(...prices);
  const span = high === low ? Math.max(4, high * 0.04) : high - low;
  const rawStep = span / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const steps = [1, 2, 2.5, 5, 10].map((value) => value * magnitude);
  let step = steps.find((value) => value >= rawStep) || magnitude * 10;
  let min = Math.max(0, Math.floor((high === low ? low - span / 2 : low) / step) * step);
  while (high > min + step * 4) {
    step = steps.find((value) => value > step) || step * 2;
    min = Math.max(0, Math.floor(low / step) * step);
  }
  const max = min + step * 4;
  const firstTime = points[0].time, lastTime = points[points.length - 1].time;
  const x = (point) => lastTime === firstTime ? (left + right) / 2 : left + (point.time - firstTime) / (lastTime - firstTime) * (right - left);
  const y = (price) => bottom - (price - min) / (max - min) * (bottom - top);
  const selected = points[selectedIndex] || points[points.length - 1];
  const line = points.map((point, index) => `${index ? "L" : "M"}${x(point)},${y(point.price)}`).join(" ");
  const labelIndexes = [...new Set([0, Math.round((points.length - 1) / 2), points.length - 1])];
  const shortDate = (time) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(time));
  const selectNearest = (event) => {
    const tapX = event.nativeEvent.locationX;
    let nearest = 0;
    points.forEach((point, index) => {
      if (Math.abs(x(point) - tapX) < Math.abs(x(points[nearest]) - tapX)) nearest = index;
    });
    onSelect(nearest);
  };
  return (
    <View style={styles.plot} onTouchEnd={selectNearest}>
      <Svg width={width} height={height} pointerEvents="none">
        {Array.from({ length: 5 }, (_, index) => {
          const price = min + (max - min) * index / 4;
          const lineY = y(price);
          return <React.Fragment key={index}>
            <Line x1={left} x2={right} y1={lineY} y2={lineY} stroke="#e0e9e1" strokeDasharray="4 4" />
            <SvgText x={left - 7} y={lineY + 4} fontSize={10} fill="#526477" textAnchor="end">
              {price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
            </SvgText>
          </React.Fragment>;
        })}
        <Path d={line} stroke="#168044" strokeWidth={2.5} fill="none" strokeLinejoin="round" />
        <Line x1={x(selected)} x2={x(selected)} y1={top} y2={bottom} stroke="#86b99a" strokeDasharray="3 3" />
        {points.length <= 35 && points.map((point, index) => (
          <Circle key={point.id || index} cx={x(point)} cy={y(point.price)} r={2.5} fill="#168044" />
        ))}
        <Circle cx={x(selected)} cy={y(selected.price)} r={5} fill="#fff" stroke="#14532d" strokeWidth={2.5} />
        {labelIndexes.map((index, position) => (
          <SvgText key={index} x={x(points[index])} y={196} fontSize={11} fill="#526477"
            textAnchor={labelIndexes.length === 1 ? "middle" : position === 0 ? "start" : position === labelIndexes.length - 1 ? "end" : "middle"}>
            {shortDate(points[index].time)}
          </SvgText>
        ))}
      </Svg>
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
  plot: { marginHorizontal: 12, height: 218 },
  chartHint: { color: "#526477", fontSize: 12, textAlign: "center", marginHorizontal: 14, marginBottom: 14 },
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
  summaryLabel: { fontSize: 12, color: "#64748b", fontWeight: "600", marginBottom: 4 },
  changeRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  changeValue: { color: "#15803d", fontSize: 14, fontWeight: "700" },
  changeDown: { color: "#b91c1c" },
  rangeValue: { color: "#14532d", fontSize: 12, fontWeight: "700" },
  footer: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 8, borderTopWidth: 1, borderTopColor: "#f3f4f6", padding: 14 },
  meta: { fontSize: 12, color: "#6b7280" },
});
