import { ORDER_SOURCES, mergeOrderSources } from "./firestoreData";

const ROLE_SOURCES = {
  Farmer: [
    { key: "listings", collection: "treeListings", ownerField: "ownerId", label: "Tree listings" },
    { key: "bids", collection: "bids", ownerField: "listingOwnerId", label: "Bids" },
  ],
  Contractor: [{ key: "bids", collection: "bids", ownerField: "contractorId", label: "Bids" }],
  Nursery: [{ key: "listings", collection: "nurseryListings", ownerField: "ownerId", label: "Plant listings" }],
  Aadti: [{ key: "bills", collection: "aadtiBills", ownerField: "aadtiId", label: "Bills" }],
  Transporter: [{ key: "trips", collection: "transporterTrips", ownerField: "transporterId", label: "Trips" }],
};

export function getDashboardSources(role) {
  if (!ROLE_SOURCES[role]) return [];
  return [
    ...ORDER_SOURCES.map((source) => ({ ...source, label: "Orders and bookings" })),
    ...ROLE_SOURCES[role],
    ...(["Farmer", "Contractor"].includes(role) ? [{
      key: "nurseries", collection: "nurseryListings", filterField: "status", filterValue: "active", label: "Nursery listings",
    }] : []),
  ];
}

export function dashboardOrders(records, uid) {
  if (!uid) return [];
  return mergeOrderSources(ORDER_SOURCES.map(({ key }) => records[key] || []))
    .filter((order) => order.buyerId === uid || order.sellerId === uid);
}

export function timestampDate(value) {
  const date = typeof value?.toDate === "function" ? value.toDate()
    : value instanceof Date ? value : value ? new Date(value) : null;
  return date && Number.isFinite(date.getTime()) ? date : null;
}

function sameDay(value, target) {
  const date = timestampDate(value);
  return date?.getFullYear() === target.getFullYear() &&
    date?.getMonth() === target.getMonth() && date?.getDate() === target.getDate();
}

const number = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;
const sum = (items, key) => items.reduce((total, item) => total + number(item[key]), 0);
export const money = (value) => `Rs ${number(value).toLocaleString("en-IN")}`;

export function dashboardStats(records, orders, uid, today = new Date()) {
  const listings = records.listings || [];
  const bills = records.bills || [];
  const trips = records.trips || [];
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const confirmed = orders.filter((order) => ["confirmed", "completed"].includes(order.status));
  const purchases = confirmed.filter((order) => order.buyerId === uid);
  const nurseryOrders = orders.filter((order) => order.orderType === "nursery_booking" && order.sellerId === uid);
  const paidBills = bills.filter((bill) => bill.status === "paid");
  const delivered = trips.filter((trip) => trip.status === "delivered");
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return {
    bidsReceived: (records.bids || []).length,
    activeBids: (records.bids || []).filter((bid) => bid.status === "pending").length,
    listingCount: listings.length,
    activeListings: listings.filter((listing) => listing.status === "active").length,
    wonDeals: purchases.length,
    totalPurchase: sum(purchases, "totalAmount"),
    totalSales: sum(confirmed.filter((order) => order.sellerId === uid), "totalAmount"),
    nurseryBookings: orders.filter((order) => order.buyerId === uid && order.orderType === "nursery_booking" && order.status !== "cancelled").length,
    nurseryOrders: nurseryOrders.length,
    todayOrders: nurseryOrders.filter((order) => sameDay(order.createdAt, today)).length,
    pendingOrders: nurseryOrders.filter((order) => order.status === "pending").length,
    nurseryEarnings: sum(nurseryOrders.filter((order) => order.status === "completed"), "totalAmount"),
    todayBills: bills.filter((bill) => sameDay(bill.createdAt, today)).length,
    todayBalance: sum(paidBills.filter((bill) => sameDay(bill.updatedAt || bill.createdAt, today)), "netAmount"),
    yesterdayBalance: sum(paidBills.filter((bill) => sameDay(bill.updatedAt || bill.createdAt, yesterday)), "netAmount"),
    commission: sum(bills, "commission"),
    farmers: new Set(bills.map((bill) => bill.farmerPhone).filter(Boolean)).size,
    pendingBills: bills.filter((bill) => bill.status === "pending").length,
    weeklyAmounts: Array.from({ length: 7 }, (_, index) => {
      const day = new Date(monday);
      day.setDate(day.getDate() + index);
      return sum(bills.filter((bill) => sameDay(bill.createdAt, day)), "totalAmount");
    }),
    todayDeliveries: delivered.filter((trip) => sameDay(trip.updatedAt || trip.createdAt, today)).length,
    yesterdayDeliveries: delivered.filter((trip) => sameDay(trip.updatedAt || trip.createdAt, yesterday)).length,
    activeTrips: trips.filter((trip) => trip.status === "active").length,
    tripEarnings: delivered.reduce((total, trip) => total + Math.max(0, number(trip.freightAmount) - number(trip.fuelCost)), 0),
  };
}
