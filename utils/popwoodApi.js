import { fetch } from "expo/fetch";

import { roles as fallbackRoles } from "../data/roles";
import { brandDisplayFields } from "./branding";

export const POPWOOD_API_BASE_URL =
  process.env.EXPO_PUBLIC_POPWOOD_API_BASE_URL?.trim() ||
  "https://ridhisidhiwood.com";

const normalizeBaseUrl = (url) => url.replace(/\/+$/, "");
const normalizedBaseUrl = normalizeBaseUrl(
  POPWOOD_API_BASE_URL
);

export const POPWOOD_DASHBOARD_URL =
  `${normalizedBaseUrl}/wp-json/popwood/v1/dashboard`;
export const POPWOOD_DASHBOARD_URLS = [
  POPWOOD_DASHBOARD_URL,
  `${normalizedBaseUrl}/?rest_route=/popwood/v1/dashboard`,
  `${normalizedBaseUrl}/index.php?rest_route=/popwood/v1/dashboard`,
];

export const defaultDashboardData = {
  primary_rate: {
    title: "Today's Rates",
    market: "Poplar Market",
    wood_type: "Poplar",
    price: null,
    currency: "INR",
    unit: "Qtl",
    updated_label: "Rate unavailable",
    display_price: "",
  },
  weather: {
    title: "Today's Weather",
    temperature: "--",
    description: "Weather unavailable",
  },
  roles: fallbackRoles,
  help_about: {
    intro: {
      title: "PopTree wood ecosystem",
      body:
        "PopTree connects farmers, aadti, contractors, nurseries, and transporters so wood trading work can move faster and stay organized.",
    },
    cards: [
      {
        id: "features",
        icon: "grid-outline",
        title: "Key features",
        body:
          "Check rates, manage listings, bids, bills, trips, messages, and role-specific dashboards from one place.",
      },
      {
        id: "start",
        icon: "play-circle-outline",
        title: "Get started",
        body:
          "Choose your role, log in with your mobile number, then continue to the tools built for your work.",
      },
      {
        id: "support",
        icon: "headset-outline",
        title: "Quick support",
        body:
          "Contact the PopTree support team for account assistance.",
      },
    ],
  },
  support: {
    phone: "",
    whatsapp: "",
    email: "",
    hours: "Mon-Sat, 9:00 AM - 6:00 PM",
  },
  announcements: [
    {
      id: "welcome",
      title: "Welcome to PopTree",
      body: "Select your role to get started.",
    },
  ],
};

export function getDisplayPrice(rate) {
  if (rate?.display_price) return rate.display_price;
  if (rate?.price === null || rate?.price === undefined || rate?.price === "") {
    return "Rate unavailable";
  }
  const price = Number(String(rate.price).replace(/,/g, ""));
  if (!Number.isFinite(price)) return "Rate unavailable";
  const currency = rate.currency === "INR" ? "Rs" : rate.currency || "Rs";
  return `${currency} ${price.toLocaleString("en-IN")} / ${rate.unit || "Qtl"}`;
}

export function mergeDashboardData(data) {
  const helpAbout = data?.help_about || {};

  return {
    ...defaultDashboardData,
    ...data,
    primary_rate: brandDisplayFields({
      ...defaultDashboardData.primary_rate,
      ...(data?.primary_rate || {}),
    }),
    weather: brandDisplayFields({
      ...defaultDashboardData.weather,
      ...(data?.weather || {}),
    }),
    roles: Array.isArray(data?.roles) && data.roles.length
      ? data.roles
      : defaultDashboardData.roles,
    help_about: {
      ...defaultDashboardData.help_about,
      ...helpAbout,
      intro: brandDisplayFields({
        ...defaultDashboardData.help_about.intro,
        ...(helpAbout.intro || {}),
      }),
      cards: (Array.isArray(helpAbout.cards) && helpAbout.cards.length
        ? helpAbout.cards
        : defaultDashboardData.help_about.cards).map(brandDisplayFields),
    },
    support: {
      ...defaultDashboardData.support,
      ...(data?.support || {}),
    },
    announcements: (Array.isArray(data?.announcements)
      ? data.announcements
      : defaultDashboardData.announcements).map(brandDisplayFields),
  };
}

let requestSequence = 0;

async function fetchDashboardUrl(url, signal, requestId) {
  const separator = url.includes("?") ? "&" : "?";
  const response = await fetch(`${url}${separator}_popwood_refresh=${requestId}`, {
    signal,
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "Cache-Control": "no-cache, no-store, max-age=0",
      Pragma: "no-cache",
    },
  });

  if (!response.ok) {
    throw new Error(
      `PopTree API failed with ${response.status}`
    );
  }

  const payload = await response.json();

  if (!payload?.success || !payload?.data) {
    throw new Error(
      "PopTree API returned invalid dashboard data"
    );
  }

  return mergeDashboardData(payload.data);
}

export async function fetchPopWoodDashboard(options = {}) {
  let lastError;
  const requestId = `${Date.now()}-${++requestSequence}`;

  for (const url of POPWOOD_DASHBOARD_URLS) {
    try {
      return await fetchDashboardUrl(
        url,
        options.signal,
        requestId
      );
    } catch (error) {
      if (error?.name === "AbortError") {
        throw error;
      }

      lastError = error;
    }
  }

  throw lastError || new Error("PopTree API request failed");
}
