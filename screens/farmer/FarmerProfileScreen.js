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
} from "../../components/FirebaseProfileSections";
import useCurrentUserProfile from "../../hooks/useCurrentUserProfile";
import HelpAboutCard from "../../components/HelpAboutCard";
import ProfileMenuItem from "../../components/ProfileMenuItem";
import {
  logoutAndRedirectToRoleSelection,
} from "../../utils/userRoleSession";

const ROLE = "Farmer";
const ACCENT_COLOR = "#14532d";

export default function FarmerProfileScreen({ navigation }) {
  const profileState = useCurrentUserProfile(ROLE);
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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ProfileIdentityCard
        accentColor={ACCENT_COLOR}
        profileStyles={styles}
        view={profileState.view}
      />

      <Text style={styles.sectionTitle}>
        Account
      </Text>

      <View style={styles.card}>
        <ProfileMenuItem label="Edit Profile" accentColor={ACCENT_COLOR} onPress={() => navigation.navigate("EditProfile")} />

        <ProfileMenuItem label="My Listings" accentColor={ACCENT_COLOR} onPress={() => navigation.navigate("MyListings")} />

        <ProfileMenuItem label="My Bids" accentColor={ACCENT_COLOR} onPress={() => navigation.navigate("FarmerBids")} />

        <ProfileMenuItem label="My Booking" accentColor={ACCENT_COLOR} onPress={() => navigation.navigate("Orders")} />

        <ProfileMenuItem label="Settings" accentColor={ACCENT_COLOR} onPress={() => navigation.navigate("Settings")} />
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
  content: { paddingBottom: 24 },
  container: {
    flex: 1,
    backgroundColor: "transparent",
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
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#fcfffb",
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
    fontSize: 19,
    color: "#203d2d",
    fontWeight: "800",
    marginTop: 22,
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: "#ffffff",
    marginHorizontal: 20,
    borderRadius: 20,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: "#dce6d8",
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
    backgroundColor: "#fff7f5",
    borderWidth: 1,
    borderColor: "#efc9c2",
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  logoutText: {
    color: "#a53024",
    fontWeight: "bold",
    fontSize: 16,
  },
});
