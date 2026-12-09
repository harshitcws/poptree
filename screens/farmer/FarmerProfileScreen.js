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
    <ScrollView style={styles.container}>
      <ProfileIdentityCard
        accentColor={ACCENT_COLOR}
        profileStyles={styles}
        view={profileState.view}
      />

      <Text style={styles.sectionTitle}>
        Account
      </Text>

      <View style={styles.card}>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() =>
            navigation.navigate("EditProfile")
          }
        >
          <Text style={styles.menuText}>
            Edit Profile
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() =>
            navigation.navigate("MyListings")
          }
        >
          <Text style={styles.menuText}>
            My Listings
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() =>
            navigation.navigate("FarmerBids")
          }
        >
          <Text style={styles.menuText}>
            My Bids
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() =>
            navigation.navigate("Orders")
          }
        >
          <Text style={styles.menuText}>
            My Booking
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() =>
            navigation.navigate("Settings")
          }
        >
          <Text style={styles.menuText}>
            Settings
          </Text>
        </TouchableOpacity>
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
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#fff",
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
