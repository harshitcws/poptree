import { fetch } from "expo/fetch";
import { POPWOOD_API_BASE_URL } from "./popwoodApi";
import { normalizeMarketHistory } from "./marketHistory";

let sequence = 0;

export async function fetchMarketHistory({ period, series, signal }) {
  const base = POPWOOD_API_BASE_URL.replace(/\/+$/, "");
  const query = `period=${encodeURIComponent(period)}&market=${encodeURIComponent(series.market)}&wood_type=${encodeURIComponent(series.wood_type)}&_popwood_refresh=${Date.now()}-${++sequence}`;
  const urls = [
    `${base}/wp-json/popwood/v1/rates/history?${query}`,
    `${base}/?rest_route=/popwood/v1/rates/history&${query}`,
    `${base}/index.php?rest_route=/popwood/v1/rates/history&${query}`,
  ];
  let lastError;
  for (const url of urls) {
    if (signal?.aborted) throw Object.assign(new Error("Cancelled"), { name: "AbortError" });
    try {
      const response = await fetch(url, { signal, cache: "no-store", headers: {
        Accept: "application/json", "Cache-Control": "no-cache, no-store, max-age=0", Pragma: "no-cache",
      } });
      if (!response.ok) {
        if (response.status === 404) throw new Error("Market history is not available on the server yet. Update the PopTree WP API plugin to version 2.1.0 or later.");
        throw new Error(`Could not load market history (HTTP ${response.status}). Please retry.`);
      }
      return normalizeMarketHistory(await response.json(), period, series);
    } catch (error) {
      if (error.name === "AbortError" || signal?.aborted) throw error;
      lastError = error;
    }
  }
  throw lastError || new Error("Could not load market history. Check your connection and retry.");
}
