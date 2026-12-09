import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  ProfileDataState,
  ProfileIdentityCard,
  ProfileOverviewRows,
} from "../../components/FirebaseProfileSections";
import useCurrentUserProfile from "../../hooks/useCurrentUserProfile";
import HelpAboutCard from "../../components/HelpAboutCard";
import useRoleProfileStats from "../../hooks/useRoleProfileStats";
import {
  logoutAndRedirectToRoleSelection,
} from "../../utils/userRoleSession";

const ROLE = "Aadti";
const ACCENT_COLOR = "#14532d";
const ACCOUNT_ITEMS = [
  { label: "Delete account", route: "DeleteAccount" },
  { label: "Edit Profile", route: "AadtiEditProfile" },
  { label: "Dashboard", route: "AadtiHome" },
  { label: "Create Bill", route: "CreateBill" },
  { label: "Bills", route: "Bills" },
  { label: "Farmers", route: "Farmers" },
  { label: "My Orders", route: "Orders" },
  { label: "Settled Deals", route: "WonDeals" },
  { label: "Market", route: "Market" },
  { label: "Reports", route: "Reports" },
];

export default function AadtiProfileScreen({
  navigation,
}) {
  const profileState = useCurrentUserProfile(ROLE);
  const stats = useRoleProfileStats(
    ROLE,
    profileState.status === "ready"
      ? profileState.user?.uid
      : null
  );

  if (profileState.status !== "ready") {
    return (
      <ProfileDataState
        accentColor={ACCENT_COLOR}
        navigation={navigation}
        retry={profileState.retry}
        role={ROLE}
        status={profileState.status}
        errorMessage={profileState.errorMessage}
      />
    );
  }

  return (
    <ScrollView style={styles.container}>
      <ProfileIdentityCard
        accentColor={ACCENT_COLOR}
        profileStyles={styles}
        showLocationPin={false}
        view={profileState.view}
      />

      <Text style={styles.sectionTitle}>
        Business Overview
      </Text>

      <View style={styles.card}>
        <ProfileOverviewRows
          accentColor={ACCENT_COLOR}
          errorMessage={stats.errorMessage}
          isLoading={stats.isLoading}
          itemStyle={styles.item}
          onRetry={stats.retry}
          rows={stats.rows}
        />
      </View>

      <Text style={styles.sectionTitle}>
        Account
      </Text>

      <View style={styles.card}>
        {ACCOUNT_ITEMS.map((item) => (
          <TouchableOpacity
            key={item.route}
            style={styles.menuItem}
            onPress={() =>
              navigation.navigate(item.route)
            }
          >
            <Text style={styles.menuText}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

            <HelpAboutCard />

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={() =>
          logoutAndRedirectToRoleSelection(navigation)
        }
      >
        <Text style={styles.logoutText}>
          Logout
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  profileCard: {
    backgroundColor: "#14532d",
    alignItems: "center",
    paddingTop: 60,
    paddingBottom: 30,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  profileImage: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 4,
    borderColor: "#fff",
  },
  name: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 15,
  },
  mobile: {
    color: "#fff",
    marginTop: 5,
  },
  location: {
    color: "#fff",
    marginTop: 5,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 25,
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: "#fff",
    marginHorizontal: 20,
    borderRadius: 15,
    padding: 15,
  },
  item: {
    fontSize: 16,
    marginBottom: 12,
  },
  menuItem: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  menuText: {
    fontSize: 16,
    fontWeight: "500",
  },
  logoutButton: {
    backgroundColor: "#d32f2f",
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 120,
    padding: 18,
    borderRadius: 15,
    alignItems: "center",
  },
  logoutText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
