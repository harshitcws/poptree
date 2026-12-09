import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { getFirebaseModules } from "../firebaseConfig";
import { subscribeToMyOrders } from "../utils/firestoreData";
import { getFirebaseErrorMessage } from "../utils/firebaseAuth";

export default function useMyOrders() {
  const [orders, setOrders] = useState([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let unsubscribe = () => {};

    setOrders([]);
    setIsLoading(true);
    setErrorMessage("");

    try {
      const { auth } = getFirebaseModules();
      setCurrentUserId(auth.currentUser?.uid || "");
      unsubscribe = subscribeToMyOrders(
        (items) => {
          setOrders(items);
          setIsLoading(false);
        },
        (error) => {
          setIsLoading(false);
          setErrorMessage(getFirebaseErrorMessage(error));
        }
      );
    } catch (error) {
      setCurrentUserId("");
      setIsLoading(false);
      setErrorMessage(getFirebaseErrorMessage(error));
    }

    return () => unsubscribe();
  }, [retryKey]);

  const retry = useCallback(() => {
    setRetryKey((value) => value + 1);
  }, []);

  return {
    orders,
    currentUserId,
    isLoading,
    errorMessage,
    retry,
  };
}
