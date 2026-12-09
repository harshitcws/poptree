import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { getFirebaseModules } from "../firebaseConfig";
import { getFirebaseErrorMessage } from "../utils/firebaseAuth";

const EMPTY_QUERIES = [];

const ROLE_QUERIES = {
  Farmer: [
    {
      key: "listings",
      collection: "treeListings",
      ownerField: "ownerId",
    },
    {
      key: "deals",
      collection: "deals",
      ownerField: "farmerId",
    },
  ],
  Contractor: [
    {
      key: "bids",
      collection: "bids",
      ownerField: "contractorId",
    },
    {
      key: "deals",
      collection: "deals",
      ownerField: "contractorId",
    },
  ],
  Nursery: [
    {
      key: "listings",
      collection: "nurseryListings",
      ownerField: "ownerId",
    },
    {
      key: "orders",
      collection: "nurseryOrders",
      ownerField: "nurseryId",
    },
  ],
  Aadti: [
    {
      key: "bills",
      collection: "aadtiBills",
      ownerField: "aadtiId",
    },
  ],
  Transporter: [
    {
      key: "trips",
      collection: "transporterTrips",
      ownerField: "transporterId",
    },
  ],
};

function numberValue(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Math.round(numberValue(value)));
}

function currency(value) {
  return `\u20B9${formatNumber(value)}`;
}

function timestampDate(value) {
  if (typeof value?.toDate === "function") {
    return value.toDate();
  }

  if (value instanceof Date) {
    return value;
  }

  return null;
}

function isToday(value) {
  const date = timestampDate(value);

  if (!date) {
    return false;
  }

  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

function sum(items, field) {
  return items.reduce(
    (total, item) => total + numberValue(item[field]),
    0
  );
}

function buildRows(role, records) {
  switch (role) {
    case "Farmer": {
      const listings = records.listings || [];
      const deals = records.deals || [];

      return [
        `\uD83C\uDF33 Trees Listed : ${formatNumber(sum(listings, "trees"))}`,
        `\uD83D\uDCB0 Total Earnings : ${currency(sum(deals, "amount"))}`,
        `\uD83D\uDCE6 Active Listings : ${listings.filter((item) => item.status === "active").length}`,
      ];
    }
    case "Contractor": {
      const bids = records.bids || [];
      const deals = records.deals || [];

      return [
        `\uD83D\uDCB0 Active Bids : ${bids.filter((item) => item.status === "pending").length}`,
        `\uD83E\uDD1D Won Deals : ${deals.filter((item) => item.status === "won").length}`,
        `\uD83E\uDEB5 Purchased Lots : ${deals.length}`,
        `Total Purchase : ${currency(sum(deals, "amount"))}`,
      ];
    }
    case "Nursery": {
      const listings = records.listings || [];
      const orders = records.orders || [];
      const completedOrders = orders.filter(
        (item) => item.status === "completed"
      );

      return [
        `\uD83C\uDF31 Active Listings : ${listings.filter((item) => item.status === "active").length}`,
        `\uD83D\uDCE6 Total Orders : ${orders.length}`,
        `\u23F3 Pending Orders : ${orders.filter((item) => item.status === "pending").length}`,
        `\uD83D\uDCB0 Total Earnings : ${currency(sum(completedOrders, "totalAmount"))}`,
      ];
    }
    case "Aadti": {
      const bills = records.bills || [];

      return [
        `Today's Bills : ${bills.filter((item) => isToday(item.createdAt)).length}`,
        `Total Commission : ${currency(sum(bills, "commission"))}`,
        `Farmers : ${new Set(bills.map((item) => item.farmerPhone).filter(Boolean)).size}`,
        `Pending Bills : ${bills.filter((item) => item.status === "pending").length}`,
      ];
    }
    case "Transporter": {
      const trips = records.trips || [];
      const deliveredTrips = trips.filter(
        (item) => item.status === "delivered"
      );
      const earnings = deliveredTrips.reduce(
        (total, item) =>
          total +
          Math.max(
            0,
            numberValue(item.freightAmount) -
              numberValue(item.fuelCost)
          ),
        0
      );

      return [
        `\uD83D\uDE9B Active Trips : ${trips.filter((item) => item.status === "active").length}`,
        `\uD83D\uDCE6 Deliveries : ${deliveredTrips.length}`,
        `Total Trips : ${trips.length}`,
        `\uD83D\uDCB0 Total Earnings : ${currency(earnings)}`,
      ];
    }
    default:
      return [];
  }
}

export default function useRoleProfileStats(role, uid) {
  const [records, setRecords] = useState({});
  const [loadedKeys, setLoadedKeys] = useState([]);
  const [error, setError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);
  const queries = ROLE_QUERIES[role] || EMPTY_QUERIES;

  useEffect(() => {
    if (!role || !uid || queries.length === 0) {
      setRecords({});
      setLoadedKeys([]);
      setError(null);
      return undefined;
    }

    let isActive = true;
    let firebase;

    setRecords({});
    setLoadedKeys([]);
    setError(null);

    try {
      firebase = getFirebaseModules();
    } catch (loadError) {
      setError(loadError);
      return undefined;
    }

    const { db, firestoreModule } = firebase;
    const unsubscribes = queries.map((queryConfig) => {
      const queryReference = firestoreModule.query(
        firestoreModule.collection(
          db,
          queryConfig.collection
        ),
        firestoreModule.where(
          queryConfig.ownerField,
          "==",
          uid
        )
      );

      return firestoreModule.onSnapshot(
        queryReference,
        (snapshot) => {
          if (!isActive) {
            return;
          }

          setRecords((current) => ({
            ...current,
            [queryConfig.key]: snapshot.docs.map((item) => ({
              id: item.id,
              ...item.data(),
            })),
          }));
          setLoadedKeys((current) =>
            current.includes(queryConfig.key)
              ? current
              : [...current, queryConfig.key]
          );
        },
        (snapshotError) => {
          if (isActive) {
            setError(snapshotError);
            setLoadedKeys((current) =>
              current.includes(queryConfig.key)
                ? current
                : [...current, queryConfig.key]
            );
          }
        }
      );
    });

    return () => {
      isActive = false;
      unsubscribes.forEach((unsubscribe) => unsubscribe());
    };
  }, [queries, retryKey, role, uid]);

  const retry = useCallback(() => {
    setRetryKey((value) => value + 1);
  }, []);

  return {
    rows: useMemo(
      () => buildRows(role, records),
      [records, role]
    ),
    isLoading:
      Boolean(uid) &&
      !error &&
      loadedKeys.length < queries.length,
    errorMessage: error
      ? getFirebaseErrorMessage(error)
      : "",
    retry,
  };
}