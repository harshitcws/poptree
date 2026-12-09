import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";

import {
  CommonActions,
  NavigationContainer,
} from "@react-navigation/native";

import {
  createNativeStackNavigator,
} from "@react-navigation/native-stack";

import {
  subscribeToFirebaseAuth,
} from "./firebaseConfig";

/* AUTH */

import SplashScreen from "./screens/auth/SplashScreen";

import LoginScreen from "./screens/auth/LoginScreen";

import OtpScreen from "./screens/auth/OtpScreen";

import ProfileSetupScreen from "./screens/auth/ProfileSetupScreen";

import RoleSelectionScreen from "./screens/auth/RoleSelectionScreen";

import DashboardScreen from "./screens/DashboardScreen";

import MarketScreen from "./screens/MarketScreen";
import AccountDeletionScreen from "./screens/AccountDeletionScreen";
import { getDemoSession, subscribeToDemo } from "./utils/demoSession";
import * as Notifications from "expo-notifications";
import { registerDevicePushTokenForUser, registerPushTokenForUser } from "./utils/pushNotifications";

import NurseryDirectoryScreen from "./screens/NurseryDirectoryScreen";

import OrdersScreen from "./screens/OrdersScreen";
import OrdersHeaderTitle from "./components/OrdersHeaderTitle";
import RoleBottomNavigation, { ROLE_MAIN_FOOTER_ROUTES } from "./components/RoleBottomNavigation";

/* FARMER */

import FarmerHomeScreen from "./screens/farmer/FarmerHomeScreen";

import AddTreeListingScreen from "./screens/farmer/AddTreeListingScreen";


import FarmerProfileScreen from "./screens/farmer/FarmerProfileScreen";

import FarmerBidsScreen from "./screens/farmer/FarmerBidsScreen";

import MyListingsScreen from "./screens/farmer/MyListingsScreen";

import EditProfileScreen from "./screens/farmer/EditProfileScreen";

import ListingDetailsScreen from "./screens/farmer/ListingDetailsScreen";

import NotificationsScreen from "./screens/farmer/NotificationsScreen";

import SettingsScreen from "./screens/farmer/SettingsScreen";

import FarmerMessagesScreen from "./screens/farmer/FarmerMessagesScreen";

/* AADTI */

import AadtiHomeScreen from "./screens/aadti/AadtiHomeScreen";

import AadtiEditProfileScreen from "./screens/aadti/AadtiEditProfileScreen";

import CreateBillScreen from "./screens/aadti/CreateBillScreen";

import AadtiProfileScreen from "./screens/aadti/AadtiProfileScreen";

import AadtiBillsScreen from "./screens/aadti/AadtiBillsScreen";

import AadtiFarmersScreen from "./screens/aadti/AadtiFarmersScreen";

import AadtiWonDealsScreen from "./screens/aadti/AadtiWonDealsScreen";


import AadtiReportsScreen from "./screens/aadti/AadtiReportsScreen";

import BillSuccessScreen from "./screens/aadti/BillSuccessScreen";

/* CONTRACTOR */

import ContractorHomeScreen from "./screens/contractor/ContractorHomeScreen";

import ContractorBrowseListingsScreen from "./screens/contractor/ContractorBrowseListingsScreen";

import ContractorListingDetailsScreen from "./screens/contractor/ContractorListingDetailsScreen";

import PlaceBidScreen from "./screens/contractor/PlaceBidScreen";

import ContractorBidsScreen from "./screens/contractor/ContractorBidsScreen";

import ContractorProfileScreen from "./screens/contractor/ContractorProfileScreen";


import ContractorMessagesScreen from "./screens/contractor/ContractorMessagesScreen";

import ContractorEditProfileScreen from "./screens/contractor/ContractorEditProfileScreen";

import ContractorSettingsScreen from "./screens/contractor/ContractorSettingsScreen";

import ContractorNotificationsScreen from "./screens/contractor/ContractorNotificationsScreen";

/* NURSERY */

import NurseryHomeScreen from "./screens/nursery/NurseryHomeScreen";

import AddPlantScreen from "./screens/nursery/AddPlantScreen";

import PlantLocationScreen from "./screens/nursery/PlantLocationScreen";

import PlantPhotosScreen from "./screens/nursery/PlantPhotosScreen";

import PlantReviewScreen from "./screens/nursery/PlantReviewScreen";

import PlantPublishedScreen from "./screens/nursery/PlantPublishedScreen";

import NurseryListingsScreen from "./screens/nursery/NurseryListingsScreen";

import NurseryMessagesScreen from "./screens/nursery/NurseryMessagesScreen";

import NurseryProfileScreen from "./screens/nursery/NurseryProfileScreen";

import NurseryEarningsScreen from "./screens/nursery/NurseryEarningsScreen";

import NurseryEditProfileScreen from "./screens/nursery/NurseryEditProfileScreen";

import NurserySettingsScreen from "./screens/nursery/NurserySettingsScreen";

import NurseryNotificationsScreen from "./screens/nursery/NurseryNotificationsScreen";

/* TRANSPORTER */

import TransporterHomeScreen from "./screens/transporter/TransporterHomeScreen";

import AddTripScreen from "./screens/transporter/AddTripScreen";
import TransporterDeliveriesScreen from "./screens/transporter/TransporterDeliveriesScreen";
import TransporterEarningsScreen from "./screens/transporter/TransporterEarningsScreen";
import TransporterEditProfileScreen from "./screens/transporter/TransporterEditProfileScreen";
import TransporterFuelReportsScreen from "./screens/transporter/TransporterFuelReportsScreen";
import TransporterMessagesScreen from "./screens/transporter/TransporterMessagesScreen";
import TransporterNotificationsScreen from "./screens/transporter/TransporterNotificationsScreen";
import TransporterProfileScreen from "./screens/transporter/TransporterProfileScreen";
import TransporterSettingsScreen from "./screens/transporter/TransporterSettingsScreen";
import TransporterTripsScreen from "./screens/transporter/TransporterTripsScreen";

import PopWoodCompanyWebsite from "./screens/website/PopWoodCompanyWebsite";

import {
  clearAuthSession,
  getSavedRoleScreen,
} from "./utils/userRoleSession";

const Stack = createNativeStackNavigator();

const PUBLIC_ROUTE_NAMES = new Set([
  "Dashboard",
  "Splash",
  "Login",
  "Otp",
  "ProfileSetup",
  "RoleSelection",
  "Market",
  "DeleteAccount",
]);

const ROUTES_WITHOUT_BACK_HEADER = new Set([
  "Dashboard",
  "Splash",
  "RoleSelection",
  "FarmerHome",
  "AadtiHome",
  "ContractorHome",
  "NurseryHome",
  "TransporterHome",
]);

const SCREEN_TITLES = {
  DeleteAccount: "Delete Account",
  Login: "Login",
  Otp: "Verify OTP",
  ProfileSetup: "Complete Profile",
  Market: "Market",
  AddTreeListing: "Add Tree Listing",
  FarmerProfile: "Farmer Profile",
  FarmerBids: "My Bids",
  MyListings: "My Listings",
  EditProfile: "Edit Profile",
  ListingDetails: "Listing Details",
  Notifications: "Notifications",
  Settings: "Settings",
  FarmerMessages: "Messages",
  AadtiProfile: "Aadti Profile",
  AadtiEditProfile: "Edit Profile",
  CreateBill: "Create Bill",
  Bills: "Bills",
  Farmers: "Farmers",
  WonDeals: "Won Deals",
  Reports: "Reports",
  BillSuccess: "Bill Success",
  ContractorBrowseListings: "Browse Listings",
  ContractorListingDetails: "Poplar Trees",
  PlaceBid: "Place Bid",
  ContractorBids: "My Bids",
  ContractorDeals: "Orders & Bookings",
  ContractorProfile: "Contractor Profile",
  ContractorMessages: "Messages",
  ContractorEditProfile: "Edit Profile",
  ContractorSettings: "Settings",
  ContractorNotifications: "Notifications",
  AddPlant: "Add Plant",
  PlantLocation: "Plant Location",
  PlantPhotos: "Plant Photos",
  PlantReview: "Review Plant",
  PlantPublished: "Plant Published",
  NurseryListings: "My Listings",
  NurseryOrders: "Orders & Bookings",
  Orders: "Orders & Bookings",
  NurseryDirectory: "Available Nurseries",
  NurseryMessages: "Messages",
  NurseryProfile: "Nursery Profile",
  NurseryEarnings: "Earnings",
  NurseryEditProfile: "Edit Nursery Profile",
  NurserySettings: "Settings",
  NurseryNotifications: "Notifications",
  TransporterTrips: "Active Trips",
  TransporterDeliveries: "Deliveries",
  TransporterFuelReports: "Fuel Reports",
  TransporterMessages: "Messages",
  TransporterEarnings: "Earnings",
  TransporterProfile: "Transporter Profile",
  AddTrip: "Add Trip",
  TransporterEditProfile: "Edit Profile",
  TransporterSettings: "Settings",
  TransporterNotifications: "Notifications",
};

const ROLE_HOME_ROUTES = new Set([
  "FarmerHome", "AadtiHome", "ContractorHome", "NurseryHome", "TransporterHome",
]);

function getScreenTitle(route) {
  if (route?.name === "AddTreeListing" &&
    route?.params?.mode === "edit") {
    return "Edit Tree Listing";
  }

  if ((
      route?.name === "ListingDetails" ||
      route?.name === "ContractorListingDetails"
    ) && route?.params?.listing?.treeType) {
    return route.params.listing.treeType + " Trees";
  }

  return SCREEN_TITLES[route?.name] || route?.name || "PopTree";
}

function StackHeaderLeft({
  navigation,
  title,
  routeName,
}) {
  const handleBackPress = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.navigate("RoleSelection");
  };

  return (
    <View style={styles.stackHeaderLeft}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Go back"
        activeOpacity={0.76}
        style={styles.stackBackButton}
        onPress={handleBackPress}
      >
        <Ionicons
          name="chevron-back"
          size={22}
          color="#14532d"
        />
        <Text style={styles.stackBackText}>
          Back
        </Text>
      </TouchableOpacity>

      <View style={styles.stackHeaderDivider} />

      <Text
        style={styles.stackHeaderTitle}
        numberOfLines={1}
      >
        {routeName === "Orders" ? <OrdersHeaderTitle fallback={title} /> : title}
      </Text>
    </View>
  );
}

function isProtectedRoute(routeName) {
  return routeName && !PUBLIC_ROUTE_NAMES.has(routeName);
}

export function NativeApp() {
  const [demo, setDemo] = useState(getDemoSession);
  useEffect(() => subscribeToDemo(setDemo), []);

  const [initialRouteName, setInitialRouteName] =
    useState(null);
  const [currentRouteName, setCurrentRouteName] = useState(null);
  const [roleHomeRoute, setRoleHomeRoute] = useState(null);
  const navigationRef = useRef(null);
  const isGuardRedirectingRef = useRef(false);

  useEffect(() => {
    let isMounted = true;
    let hasResolved = false;

    const unsubscribe = subscribeToFirebaseAuth(
      async (user) => {
        if (!isMounted || hasResolved) {
          return;
        }

        hasResolved = true;
        let routeName = "RoleSelection";

        if (user) {
          try {
            const savedRoleScreen =
              await getSavedRoleScreen();

            if (savedRoleScreen) {
              routeName = savedRoleScreen;
            } else {
              await clearAuthSession();
            }
          } catch (error) {
            // Keep the signed-in user blocked if Firestore is unavailable.
          }
        }

        if (isMounted) {
          setInitialRouteName(routeName);
        }
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let activeUser = null;
    const tokenSubscription = Notifications.addPushTokenListener((deviceToken) => {
      if (Platform.OS === "android" && activeUser && !activeUser.isDemo && deviceToken?.data) {
        registerDevicePushTokenForUser(activeUser, deviceToken.data).catch(() => {
          // Retry registration on the next launch if the token refresh cannot be saved.
        });
      }
    });
    const unsubscribe = subscribeToFirebaseAuth((user) => {
      activeUser = user;
      if (user && !user.isDemo) {
        registerPushTokenForUser(user).catch(() => {
          // Push permission or registration can be retried on the next app launch.
        });
      }
    });
    return () => {
      activeUser = null;
      tokenSubscription.remove();
      unsubscribe();
    };
  }, []);

  const resetToRoleSelection = () => {
    navigationRef.current?.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [
          {
            name: "RoleSelection",
          },
        ],
      })
    );
  };

  const guardProtectedRoute = async () => {
    if (isGuardRedirectingRef.current) {
      return;
    }

    const currentRouteName =
      navigationRef.current?.getCurrentRoute()?.name;

    if (!isProtectedRoute(currentRouteName)) {
      return;
    }

    try {
      const savedRoleScreen =
        await getSavedRoleScreen();

      if (savedRoleScreen) {
        return;
      }
    } catch (error) {
      // Treat unreadable session storage as signed out.
    }

    isGuardRedirectingRef.current = true;
    resetToRoleSelection();

    setTimeout(() => {
      isGuardRedirectingRef.current = false;
    }, 0);
  };


  if (!initialRouteName) {
    return (
      <SafeAreaProvider>
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color="#14532d"
          />
        </View>
      </SafeAreaProvider>
    );
  }

  const handleNavigationChange = () => {
    const routeName = navigationRef.current?.getCurrentRoute()?.name || null;
    setCurrentRouteName(routeName);
    if (ROLE_HOME_ROUTES.has(routeName)) setRoleHomeRoute(routeName);
    else if (routeName === "RoleSelection") setRoleHomeRoute(null);
    guardProtectedRoute();
  };

  const showRoleFooter = ROLE_MAIN_FOOTER_ROUTES[roleHomeRoute]
    ?.has(currentRouteName);

  return (
    <SafeAreaProvider>
      {demo ? <SafeAreaView edges={["top"]} style={{ paddingHorizontal: 20, paddingVertical: 10, backgroundColor: "#dcfce7" }}>
        <Text style={{ color: "#14532d", fontWeight: "700" }}>Demo access - {demo.role} - read-only</Text>
      </SafeAreaView> : null}
      <View style={{ flex: 1 }}>
      <View style={{ flex: 1, overflow: "hidden" }}>
      <NavigationContainer
        ref={navigationRef}
        style={{ flex: 1 }}
        onReady={handleNavigationChange}
        onStateChange={handleNavigationChange}
      >

        <Stack.Navigator
          initialRouteName={initialRouteName}
          screenOptions={({ route, navigation }) => {
            const title = getScreenTitle(route);

            return {
              headerShown: !ROUTES_WITHOUT_BACK_HEADER.has(route.name),
              headerTitle: "",
              headerBackVisible: false,
              headerBackTitle: "",
              headerTintColor: "#14532d",
              headerShadowVisible: false,
              headerStyle: {
                backgroundColor: "#f5f5f5",
              },
              headerLeft: () => (
                <StackHeaderLeft
                  navigation={navigation}
                  title={title}
                  routeName={route.name}
                />
              ),
              contentStyle: {
                backgroundColor: "#f5f5f5",
              },
            };
          }}
        >
          <Stack.Screen
            name="Dashboard"
            component={DashboardScreen}
          />

          {/* AUTH */}
          <Stack.Screen name="DeleteAccount" component={AccountDeletionScreen} />

          <Stack.Screen
            name="Splash"
            component={SplashScreen}
          />

          <Stack.Screen
            name="Login"
            component={LoginScreen}
          />

          <Stack.Screen
            name="Otp"
            component={OtpScreen}
          />

          <Stack.Screen
            name="ProfileSetup"
            component={ProfileSetupScreen}
          />

          <Stack.Screen
            name="RoleSelection"
            component={RoleSelectionScreen}
          />
          <Stack.Screen
            name="Market"
            component={MarketScreen}
          />

          <Stack.Screen
            name="NurseryDirectory"
            component={NurseryDirectoryScreen}
          />

          <Stack.Screen
            name="Orders"
            component={OrdersScreen}
          />

          {/* FARMER */}

          <Stack.Screen
            name="FarmerHome"
            component={FarmerHomeScreen}
          />

          <Stack.Screen
            name="AddTreeListing"
            component={AddTreeListingScreen}
          />

          <Stack.Screen
            name="FarmerProfile"
            component={FarmerProfileScreen}
          />

          <Stack.Screen
            name="FarmerBids"
            component={FarmerBidsScreen}
          />

          <Stack.Screen
            name="MyListings"
            component={MyListingsScreen}
          />

          <Stack.Screen
            name="EditProfile"
            component={EditProfileScreen}
          />

          <Stack.Screen
            name="ListingDetails"
            component={ListingDetailsScreen}
          />

          <Stack.Screen
            name="Notifications"
            component={NotificationsScreen}
          />

          <Stack.Screen
            name="Settings"
            component={SettingsScreen}
          />

          <Stack.Screen
            name="FarmerMessages"
            component={FarmerMessagesScreen}
          />

          {/* AADTI */}

          <Stack.Screen
            name="AadtiHome"
            component={AadtiHomeScreen}
          />
          <Stack.Screen
            name="AadtiProfile"
            component={AadtiProfileScreen}
          />
          <Stack.Screen
            name="AadtiEditProfile"
            component={AadtiEditProfileScreen}
          />
          <Stack.Screen
            name="CreateBill"
            component={CreateBillScreen}
          />

          <Stack.Screen
            name="Bills"
            component={AadtiBillsScreen}
          />

          <Stack.Screen
            name="Farmers"
            component={AadtiFarmersScreen}
          />

          <Stack.Screen
            name="WonDeals"
            component={AadtiWonDealsScreen}
          />

          <Stack.Screen
            name="Reports"
            component={AadtiReportsScreen}
          />

          <Stack.Screen
            name="BillSuccess"
            component={BillSuccessScreen}
          />

          {/* CONTRACTOR */}

          <Stack.Screen
            name="ContractorHome"
            component={ContractorHomeScreen}
          />

          <Stack.Screen
            name="ContractorBrowseListings"
            component={ContractorBrowseListingsScreen}
          />

          <Stack.Screen
            name="ContractorListingDetails"
            component={ContractorListingDetailsScreen}
          />

          <Stack.Screen
            name="PlaceBid"
            component={PlaceBidScreen}
          />
          <Stack.Screen
            name="ContractorBids"
            component={ContractorBidsScreen}
          />

          <Stack.Screen
            name="ContractorDeals"
            component={OrdersScreen}
          />

          <Stack.Screen
            name="ContractorProfile"
            component={ContractorProfileScreen}
          />

          <Stack.Screen
            name="ContractorMessages"
            component={ContractorMessagesScreen}
          />

          <Stack.Screen
            name="ContractorEditProfile"
            component={ContractorEditProfileScreen}
          />

          <Stack.Screen
            name="ContractorSettings"
            component={ContractorSettingsScreen}
          />

          <Stack.Screen
            name="ContractorNotifications"
            component={ContractorNotificationsScreen}
          />

          {/* NURSERY */}

          <Stack.Screen
            name="NurseryHome"
            component={NurseryHomeScreen}
          />

          <Stack.Screen
            name="AddPlant"
            component={AddPlantScreen}
          />

          <Stack.Screen
            name="PlantLocation"
            component={PlantLocationScreen}
          />

          <Stack.Screen
            name="PlantPhotos"
            component={PlantPhotosScreen}
          />

          <Stack.Screen
            name="PlantReview"
            component={PlantReviewScreen}
          />

          <Stack.Screen
            name="PlantPublished"
            component={PlantPublishedScreen}
          />

          <Stack.Screen
            name="NurseryListings"
            component={NurseryListingsScreen}
          />

          <Stack.Screen
            name="NurseryOrders"
            component={OrdersScreen}
          />

          <Stack.Screen
            name="NurseryMessages"
            component={NurseryMessagesScreen}
          />

          <Stack.Screen
            name="NurseryProfile"
            component={NurseryProfileScreen}
          />

          <Stack.Screen
            name="NurseryEarnings"
            component={NurseryEarningsScreen}
          />

          <Stack.Screen
            name="NurseryEditProfile"
            component={NurseryEditProfileScreen}
          />

          <Stack.Screen
            name="NurserySettings"
            component={NurserySettingsScreen}
          />

          <Stack.Screen
            name="NurseryNotifications"
            component={NurseryNotificationsScreen}
          />

          {/* TRANSPORTER */}

          <Stack.Screen
            name="TransporterHome"
            component={TransporterHomeScreen}
          />

          <Stack.Screen name="TransporterTrips" component={TransporterTripsScreen} />
          <Stack.Screen name="TransporterDeliveries" component={TransporterDeliveriesScreen} />
          <Stack.Screen name="TransporterFuelReports" component={TransporterFuelReportsScreen} />
          <Stack.Screen name="TransporterMessages" component={TransporterMessagesScreen} />
          <Stack.Screen name="TransporterEarnings" component={TransporterEarningsScreen} />
          <Stack.Screen name="TransporterProfile" component={TransporterProfileScreen} />
          <Stack.Screen name="AddTrip" component={AddTripScreen} />
          <Stack.Screen name="TransporterEditProfile" component={TransporterEditProfileScreen} />
          <Stack.Screen name="TransporterSettings" component={TransporterSettingsScreen} />
          <Stack.Screen
            name="TransporterNotifications"
            component={TransporterNotificationsScreen}
          />

        </Stack.Navigator>

      </NavigationContainer>
      </View>
      {showRoleFooter ? (
        <RoleBottomNavigation
          navigationRef={navigationRef}
          roleHomeRoute={roleHomeRoute}
          routeName={currentRouteName}
        />
      ) : null}
      </View>
    </SafeAreaProvider>

  );
}
export default function App() {
  if (Platform.OS === "web") {
    return <PopWoodCompanyWebsite />;
  }

  return <NativeApp />;
}

const styles = StyleSheet.create({

  
  stackHeaderLeft: {
    width: 310,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
  },

  stackBackButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingRight: 10,
  },

  stackBackText: {
    color: "#14532d",
    fontSize: 15,
    fontWeight: "700",
    marginLeft: 1,
  },

  stackHeaderDivider: {
    width: 1,
    height: 22,
    backgroundColor: "#d1fae5",
    marginRight: 12,
  },

  stackHeaderTitle: {
    flexShrink: 1,
    color: "#111827",
    fontSize: 18,
    fontWeight: "800",
  },
loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f5f5",
  },

});
