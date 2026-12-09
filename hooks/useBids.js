import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { Alert } from "react-native";
import { getFirebaseErrorMessage } from "../utils/firebaseAuth";
import { setBidStatus, subscribeToListingBids, subscribeToReceivedBids, subscribeToMyBids } from "../utils/firestoreData";

function bidError(error) {
  if (/permission-denied/.test(error?.code || "")) {
    return "Bids could not be loaded for this account. Check that you are signed in with the correct role, then retry.";
  }
  if (/unavailable|network-request-failed/.test(error?.code || "")) {
    return "Bids could not be loaded. Check your connection and retry.";
  }
  return getFirebaseErrorMessage(error);
}

export default function useBids(mode, listingId = null) {
  const [bids, setBids] = useState([]);
  const [isLoading, setLoading] = useState(true);
  const [errorMessage, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    setError("");
    const loaded = (rows, meta) => {
      if (!active) return;
      setBids(rows);
      setLoading(Boolean(meta?.loading));
      setError("");
    };
    const failed = (error) => {
      if (!active) return;
      setBids([]);
      setLoading(false);
      setError(bidError(error));
    };
    let stop = () => {};
    try {
      stop = mode === "listing" ? subscribeToListingBids(listingId, loaded, failed)
        : mode === "received" ? subscribeToReceivedBids(loaded, failed)
          : subscribeToMyBids(loaded, failed);
    } catch (error) { failed(error); }
    return () => { active = false; stop(); };
  }, [mode, listingId, revision]));
  return { bids, isLoading, errorMessage, refresh };
}

export function useFarmerBidActions(navigation, refresh) {
  const [busyBidId, setBusyBidId] = useState("");
  const saving = useRef(false);
  const active = useRef(true);
  useFocusEffect(useCallback(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []));
  const updateBid = async (bid, status) => {
    if (saving.current) return;
    saving.current = true;
    setBusyBidId(bid.id);
    try {
      await setBidStatus(bid, status);
      if (!active.current) return;
      refresh();
      Alert.alert(status === "accepted" ? "Bid accepted" : "Bid rejected",
        status === "accepted"
          ? "The listing is sold and the confirmed order is visible to both users."
          : "The contractor can see the updated bid status.",
        status === "accepted" ? [
          { text: "Continue", style: "cancel" },
          { text: "View My Booking", onPress: () => navigation.navigate("Orders") },
        ] : [{ text: "OK" }]);
    } catch (error) {
      if (!active.current) return;
      refresh();
      Alert.alert(error.code === "bid/accepted-cleanup-pending" ? "Order confirmed" : "Could not update bid",
        getFirebaseErrorMessage(error), [
          { text: "Close", style: "cancel" },
          { text: "Retry", onPress: () => updateBid(bid, status) },
        ]);
    } finally { saving.current = false; if (active.current) setBusyBidId(""); }
  };
  return { busyBidId, updateBid };
}
