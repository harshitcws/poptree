import {
  useMemo,
} from "react";

import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";

import { roles as appRoles } from "../../data/roles";
import { getDisplayPrice } from "../../utils/popwoodApi";
import useDashboardData from "../../hooks/useDashboardData";

const roleIconNames = {
  Farmer: "leaf-outline",
  Contractor: "construct-outline",
  Nursery: "flower-outline",
};

const HIDDEN_ROLE_NAMES = new Set(["Aadti", "Transporter"]);

function buildRoleItems(apiRoles) {
  const roles = Array.isArray(apiRoles) && apiRoles.length
    ? apiRoles
    : appRoles;

  return roles.map((role) => {
    const appRole = appRoles.find(
      (item) => item.name === role.name
    );

    return {
      ...role,
      screen: appRole?.screen || role.screen,
      isAvailable: Boolean(appRole),
    };
  });
}

export default function RoleSelectionScreen({
  navigation,
}) {
  const insets = useSafeAreaInsets();
  const { dashboardData, isLoading, isRefreshing, errorMessage: apiError, refresh } = useDashboardData();

  const rate = dashboardData.primary_rate;
  const announcements = Array.isArray(
    dashboardData.announcements
  )
    ? dashboardData.announcements
    : [];

  const roleItems = useMemo(
    () => buildRoleItems(dashboardData.roles).filter((role) => !HIDDEN_ROLE_NAMES.has(role.name)),
    [dashboardData.roles]
  );

  const handleRolePress = (role) => {
    if (!role.isAvailable) {
      return;
    }

    navigation.navigate("Login", {
      selectedRole: role.name,
      selectedRoleScreen: role.screen,
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            colors={["#14532d"]}
            tintColor="#14532d"
          />
        }
        contentContainerStyle={{
          paddingBottom: 32 + insets.bottom,
        }}
      >
        <View style={styles.headerCard}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.welcomeText}>
              Welcome to
            </Text>

            <Text style={styles.traderName}>
              PopTree
            </Text>
          </View>

          {isLoading ? (
            <ActivityIndicator
              color="#166534"
              size="small"
            />
          ) : (
            <TouchableOpacity
              onPress={() => navigation.navigate("Login")}
            >
              <Ionicons
                name="log-in-outline"
                size={28}
                color="#166534"
              />
            </TouchableOpacity>
          )}
        </View>

        {apiError ? (
          <View style={styles.statusCard}>
            <Ionicons
              name="cloud-offline-outline"
              size={18}
              color="#92400e"
            />
            <Text style={styles.statusText}>
              {apiError}
            </Text>
          </View>
        ) : null}

        {announcements.map((announcement) => (
          <View
            key={announcement.id || announcement.title}
            style={styles.announcementCard}
          >
            <Ionicons
              name="megaphone-outline"
              size={22}
              color="#14532d"
            />

            <View style={styles.announcementTextWrap}>
              <Text style={styles.announcementTitle}>
                {announcement.title}
              </Text>

              <Text style={styles.announcementBody}>
                {announcement.body}
              </Text>
            </View>
          </View>
        ))}

        <TouchableOpacity
          style={styles.priceCard}
          activeOpacity={0.88}
          onPress={() => navigation.navigate("Market")}
        >
          <Text style={styles.cardTitle}>
            {rate.title}
          </Text>

          <Text style={styles.price}>
            {getDisplayPrice(rate)}
          </Text>

          <Text style={styles.marketText}>
            {rate.market} {rate.wood_type
              ? `- ${rate.wood_type}`
              : ""}
          </Text>

        </TouchableOpacity>

        <Text style={styles.sectionTitle}>
          Role Selection
        </Text>

        <View style={styles.actionsContainer}>
          {roleItems.map((role) => (
            <TouchableOpacity
              key={role.id || role.name}
              style={[
                styles.actionCard,
                !role.isAvailable &&
                  styles.actionCardDisabled,
              ]}
              onPress={() => handleRolePress(role)}
              disabled={!role.isAvailable}
            >
              <Ionicons
                name={
                  roleIconNames[role.name] ||
                  "person-outline"
                }
                size={32}
                color={
                  role.isAvailable
                    ? "#14532d"
                    : "#9ca3af"
                }
              />

              <Text
                style={[
                  styles.actionText,
                  !role.isAvailable &&
                    styles.actionTextDisabled,
                ]}
              >
                {role.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    paddingTop: 20,
  },

  headerCard: {
    backgroundColor: "#fff",
    marginHorizontal: 20,
    marginTop: 25,
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderRadius: 24,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 5,
  },

  headerTextWrap: {
    flex: 1,
  },

  welcomeText: {
    fontSize: 13,
    color: "#666",
    fontWeight: "500",
  },

  traderName: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#111",
    marginTop: 2,
  },

  statusCard: {
    backgroundColor: "#fffbeb",
    borderColor: "#fde68a",
    borderWidth: 1,
    borderRadius: 14,
    marginHorizontal: 20,
    marginTop: 14,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
  },

  statusText: {
    color: "#92400e",
    marginLeft: 8,
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },

  announcementCard: {
    backgroundColor: "#fff",
    marginHorizontal: 20,
    marginTop: 14,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "flex-start",
    borderWidth: 1,
    borderColor: "#dcfce7",
  },

  announcementTextWrap: {
    flex: 1,
    marginLeft: 12,
  },

  announcementTitle: {
    color: "#111",
    fontSize: 15,
    fontWeight: "700",
  },

  announcementBody: {
    color: "#555",
    marginTop: 4,
    lineHeight: 19,
  },

  priceCard: {
    backgroundColor: "#14532d",
    margin: 20,
    borderRadius: 20,
    padding: 24,
  },

  cardTitle: {
    color: "#ddd",
    fontSize: 16,
  },

  price: {
    color: "#fff",
    fontSize: 34,
    fontWeight: "bold",
    marginTop: 10,
  },

  marketText: {
    color: "#bbf7d0",
    marginTop: 8,
    fontWeight: "600",
  },

  sectionTitle: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
    paddingHorizontal: 20,
    color: "#111",
  },

  actionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },

  actionCard: {
    width: "47%",
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 22,
    alignItems: "center",
    marginBottom: 16,
    elevation: 2,
  },

  actionCardDisabled: {
    backgroundColor: "#f3f4f6",
    elevation: 0,
  },

  actionText: {
    marginTop: 10,
    textAlign: "center",
    fontWeight: "600",
    color: "#111",
  },

  actionTextDisabled: {
    color: "#9ca3af",
  },

});
