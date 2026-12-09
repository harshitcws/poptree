import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { getFirebaseModules } from "../firebaseConfig";
import { getFirebaseErrorMessage } from "../utils/firebaseAuth";

const BUSINESS_ROLES = new Set([
  "Aadti",
  "Contractor",
  "Nursery",
  "Transporter",
]);

const INITIAL_STATE = {
  user: null,
  profile: null,
  status: "loading",
  error: null,
};

export default function useCurrentUserProfile(expectedRole) {
  const [state, setState] = useState(INITIAL_STATE);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let isActive = true;
    let unsubscribeProfile = () => {};
    let firebase;

    try {
      firebase = getFirebaseModules();
    } catch (error) {
      setState({
        user: null,
        profile: null,
        status: "error",
        error,
      });
      return undefined;
    }

    const {
      auth,
      authModule,
      db,
      firestoreModule,
    } = firebase;

    const unsubscribeAuth = authModule.onAuthStateChanged(
      auth,
      (user) => {
        unsubscribeProfile();
        unsubscribeProfile = () => {};

        if (!isActive) {
          return;
        }

        if (!user?.uid) {
          setState({
            user: null,
            profile: null,
            status: "unauthenticated",
            error: null,
          });
          return;
        }

        setState({
          user,
          profile: null,
          status: "loading",
          error: null,
        });

        unsubscribeProfile = firestoreModule.onSnapshot(
          firestoreModule.doc(db, "users", user.uid),
          (snapshot) => {
            if (!isActive) {
              return;
            }

            if (!snapshot.exists()) {
              setState({
                user,
                profile: null,
                status: "missing",
                error: null,
              });
              return;
            }

            const profile = {
              id: snapshot.id,
              ...snapshot.data(),
            };

            if (!profile.profileComplete) {
              setState({
                user,
                profile: null,
                status: "missing",
                error: null,
              });
              return;
            }

            if (profile.status !== "active") {
              setState({
                user,
                profile: null,
                status: "error",
                error: new Error(
                  "This Firebase profile is not active."
                ),
              });
              return;
            }

            if (
              profile.uid !== user.uid ||
              profile.phoneNumber !== user.phoneNumber
            ) {
              setState({
                user,
                profile: null,
                status: "error",
                error: new Error(
                  "The Firebase profile does not match the verified account."
                ),
              });
              return;
            }

            if (
              expectedRole &&
              profile.selectedRole !== expectedRole
            ) {
              setState({
                user,
                profile: null,
                status: "role-mismatch",
                error: new Error(
                  `This profile belongs to the ${profile.selectedRole || "unknown"} role.`
                ),
              });
              return;
            }

            setState({
              user,
              profile,
              status: "ready",
              error: null,
            });
          },
          (error) => {
            if (isActive) {
              setState({
                user,
                profile: null,
                status: "error",
                error,
              });
            }
          }
        );
      }
    );

    return () => {
      isActive = false;
      unsubscribeProfile();
      unsubscribeAuth();
    };
  }, [expectedRole, retryKey]);

  const retry = useCallback(() => {
    setState(INITIAL_STATE);
    setRetryKey((value) => value + 1);
  }, []);

  const view = useMemo(() => {
    const { profile, user } = state;

    if (!profile || !user) {
      return null;
    }

    const accountName = String(profile.displayName || "").trim();
    const organizationName = String(
      profile.organizationName || ""
    ).trim();
    const displayName = BUSINESS_ROLES.has(
      profile.selectedRole
    )
      ? organizationName || accountName
      : accountName;
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");

    return {
      displayName: displayName || "Profile name unavailable",
      accountName,
      organizationName,
      phoneNumber:
        profile.phoneNumber || user.phoneNumber || "Phone unavailable",
      location:
        [profile.locality, profile.district]
          .map((value) => String(value || "").trim())
          .filter(Boolean)
          .join(", ") || "Location unavailable",
      photoUrl:
        profile.photoUrl ||
        profile.photoURL ||
        profile.profileImageUrl ||
        user.photoURL ||
        "",
      initials: initials || "PW",
      role: profile.selectedRole,
    };
  }, [state]);

  return {
    ...state,
    view,
    isLoading: state.status === "loading",
    isMissing: state.status === "missing",
    errorMessage: state.error
      ? getFirebaseErrorMessage(state.error)
      : "",
    retry,
  };
}