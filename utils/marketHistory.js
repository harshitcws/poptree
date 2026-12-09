export const MARKET_HISTORY_PERIODS = [
  { id: "15d", label: "15 Days" }, { id: "1m", label: "1 Month" },
  { id: "6m", label: "6 Months" }, { id: "1y", label: "1 Year" },
  { id: "5y", label: "5 Years" },
];

export function normalizeMarketHistory(payload, period, series) {
  const data = payload?.data;
  if (!payload?.success || data?.period !== period || !Array.isArray(data.points) || data.points.length > 200 ||
      data.series?.market !== series.market || data.series?.wood_type !== series.wood_type ||
      data.series?.currency !== "INR" || data.series?.unit !== "Qtl" ||
      !["day", "week", "month"].includes(data.resolution)) {
    throw new Error("The market history response is invalid. Please retry.");
  }
  const start = Date.parse(data.start_at), end = Date.parse(data.end_at);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) throw new Error("The market history date range is invalid.");
  const unique = new Map();
  for (const point of data.points) {
    const time = Date.parse(point.recorded_at);
    const price = typeof point.price === "number" ? point.price : NaN;
    if (!Number.isFinite(time) || time < start || time > end || !Number.isFinite(price) || price <= 0) {
      throw new Error("The market history contains an invalid observation. Please retry.");
    }
    const isDemo = point.is_demo === true || point.source === "simulated";
    const source = isDemo ? "simulated" : ["current_rate", "carried_forward", "legacy_saved"].includes(point.source) ? point.source : "verified";
    unique.set(time, { id: String(point.id), recorded_at: point.recorded_at, time, price,
      source, is_demo: isDemo, timestamp_kind: point.timestamp_kind || "published_at",
      rate_date: point.rate_date, updated_at: point.updated_at, last_manual_update_at: point.last_manual_update_at });
  }
  const points = [...unique.values()].sort((a, b) => a.time - b.time);
  return { ...data, points, contains_simulated: data.contains_simulated === true || points.some((point) => point.is_demo) };
}

export function formatHistoryDate(time, exact = false) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC", day: "2-digit", month: "short", year: "numeric",
    ...(exact ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  }).format(new Date(time)) + (exact ? " UTC" : "");
}

export function formatHistoryRate(price) {
  return `Rs ${price.toLocaleString("en-IN", { maximumFractionDigits: 4 })} / Qtl`;
}

export function createMarketHistoryController({ fetchHistory, series, enabled = true, timeoutMs = 20000 }) {
  let state = { period: "15d", data: null, isLoading: enabled, isRefreshing: false, error: "", enabled };
  let active = null, generation = 0, alive = false;
  const listeners = new Set();
  const publish = (values) => { state = { ...state, ...values }; listeners.forEach((fn) => fn()); };

  function load(period, refreshing) {
    if (!alive || !enabled) return Promise.resolve(null);
    if (active?.period === period) return active.promise;
    const token = ++generation;
    active?.controller.abort();
    const controller = new AbortController();
    const request = { period, controller };
    active = request;
    publish({ period, data: state.period === period ? state.data : null, error: "",
      isLoading: state.period !== period || !state.data, isRefreshing: refreshing });
    let timer;
    const interruption = new Promise((_, reject) => {
      controller.signal.addEventListener("abort", () => reject(Object.assign(new Error("Cancelled"), { name: "AbortError" })), { once: true });
      timer = setTimeout(() => {
        reject(new Error("Market history timed out. Check your connection and retry."));
        controller.abort();
      }, timeoutMs);
    });
    request.promise = Promise.race([
      Promise.resolve().then(() => fetchHistory({ period, series, signal: controller.signal })), interruption,
    ]).then((data) => {
      if (alive && token === generation) publish({ data, error: "" });
      return data;
    }).catch((error) => {
      if (alive && token === generation && error.name !== "AbortError") {
        publish({ error: error.message || "Could not load market history. Please retry." });
      }
      return null;
    }).finally(() => {
      clearTimeout(timer);
      if (active === request) active = null;
      if (alive && token === generation) publish({ isLoading: false, isRefreshing: false });
    });
    return request.promise;
  }

  const refresh = ({ refreshing = true } = {}) => load(state.period, refreshing);
  return {
    getSnapshot: () => state,
    subscribe(callback) { listeners.add(callback); return () => listeners.delete(callback); },
    start() { alive = true; return refresh({ refreshing: false }); },
    dispose() { alive = false; generation++; active?.controller.abort(); active = null; },
    refresh,
    selectPeriod(period) {
      if (!MARKET_HISTORY_PERIODS.some((item) => item.id === period) || period === state.period) return Promise.resolve(null);
      if (!enabled) { publish({ period }); return Promise.resolve(null); }
      return load(period, false);
    },
  };
}
