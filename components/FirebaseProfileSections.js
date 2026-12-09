import React from "react";
import LocationMapButton from "./LocationMapButton";

import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export function ProfileIdentityCard({
  accentColor,
  profileStyles,
  showLocationPin = true,
  view,
}) {
  return (
    <View style={styles.identityCard}>
      {view.photoUrl ? (
        <Image
          source={{ uri: view.photoUrl }}
          style={styles.identityAvatar}
        />
      ) : (
        <View
          style={[
            styles.identityAvatar,
            styles.initialsAvatar,
          ]}
        >
          <Text
            style={[
              styles.initialsText,
              { color: accentColor },
            ]}
          >
            {view.initials}
          </Text>
        </View>
      )}

      <Text style={styles.identityName} numberOfLines={2}>
        {view.displayName}
      </Text>

      <Text style={styles.identityPhone}>
        {view.phoneNumber}
      </Text>

      <View style={styles.locationRow}>
        <Text style={styles.identityLocation} numberOfLines={2}>
          {showLocationPin ? "\uD83D\uDCCD " : ""}
          {view.location}
        </Text>
        <LocationMapButton
          location={view.location}
          size={18}
          iconColor={accentColor}
          backgroundColor="#dcfce7"
          buttonStyle={styles.identityMapButton}
        />
      </View>
    </View>
  );
}

export function ProfileOverviewRows({
  accentColor,
  errorMessage,
  isLoading,
  itemStyle,
  onRetry,
  rows,
}) {
  if (isLoading) {
    return (
      <View style={styles.overviewState}>
        <ActivityIndicator color={accentColor} />
        <Text style={styles.overviewText}>
          Loading overview...
        </Text>
      </View>
    );
  }

  if (errorMessage) {
    return (
      <View style={styles.overviewState}>
        <Text style={styles.overviewError}>
          {errorMessage}
        </Text>
        <TouchableOpacity onPress={onRetry}>
          <Text
            style={[
              styles.retryLink,
              { color: accentColor },
            ]}
          >
            Retry
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return rows.map((row) => (
    <Text key={row} style={itemStyle}>
      {row}
    </Text>
  ));
}

export function ProfileDataState({
  accentColor,
  navigation,
  retry,
  role,
  status,
  errorMessage,
}) {
  if (status === "loading") {
    return (
      <View style={styles.screenState}>
        <ActivityIndicator
          size="large"
          color={accentColor}
        />
        <Text style={styles.stateText}>
          Loading your profile...
        </Text>
      </View>
    );
  }

  const isMissing = status === "missing";
  const isSignedOut = status === "unauthenticated";
  const isRoleMismatch = status === "role-mismatch";
  const title = isMissing
    ? "Profile details not found"
    : isSignedOut
      ? "Login required"
      : "Could not load profile";
  const message = isMissing
    ? "Complete your verified profile to continue."
    : isSignedOut
      ? "Log in again to view this profile."
      : errorMessage || "Please try again.";

  const handleAction = () => {
    if (isMissing) {
      navigation.navigate("ProfileSetup", {
        selectedRole: role,
      });
      return;
    }

    if (isSignedOut || isRoleMismatch) {
      navigation.reset({
        index: 0,
        routes: [{ name: "RoleSelection" }],
      });
      return;
    }

    retry();
  };

  return (
    <View style={styles.screenState}>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{message}</Text>
      <TouchableOpacity
        style={[
          styles.stateButton,
          { backgroundColor: accentColor },
        ]}
        onPress={handleAction}
      >
        <Text style={styles.stateButtonText}>
          {isMissing
            ? "Complete Profile"
            : isSignedOut || isRoleMismatch
              ? "Choose Role"
              : "Retry"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  identityCard: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 20,
    borderRadius: 24,
    backgroundColor: "#fff",
    alignItems: "center",
    shadowColor: "#10251a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
  },
  identityAvatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: "#dcfce7",
    backgroundColor: "#f0fdf4",
  },
  identityName: {
    marginTop: 12,
    color: "#111827",
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
    textAlign: "center",
  },
  identityPhone: { marginTop: 4, color: "#64748b", fontSize: 14 },
  identityLocation: { flex: 1, color: "#475569", fontSize: 14, lineHeight: 20 },
  identityMapButton: { width: 40, height: 40, borderRadius: 12, marginLeft: 8 },
  initialsAvatar: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  locationRow: { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6, marginTop: 12 },
  initialsText: {
    fontSize: 32,
    fontWeight: "bold",
  },
  overviewState: {
    minHeight: 72,
    alignItems: "center",
    justifyContent: "center",
  },
  overviewText: {
    marginTop: 8,
    color: "#475569",
    fontSize: 14,
  },
  overviewError: {
    color: "#b91c1c",
    fontSize: 14,
    textAlign: "center",
  },
  retryLink: {
    marginTop: 10,
    fontSize: 15,
    fontWeight: "700",
  },
  screenState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    backgroundColor: "#f5f5f5",
  },
  stateTitle: {
    color: "#111827",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  stateText: {
    marginTop: 10,
    color: "#475569",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  stateButton: {
    minHeight: 48,
    minWidth: 150,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  stateButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
});
