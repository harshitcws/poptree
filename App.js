import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";
import BotanicalBackdrop from "./components/BotanicalBackdrop";

import {
  CommonActions,
  DefaultTheme,
  NavigationContainer,
} from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";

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
const botanicalNavigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: "transparent", card: "transparent" },
};

const botanicalScreens = new WeakMap();
function withBotanicalScreen(Screen) {
  if (!botanicalScreens.has(Screen)) {
    const WrappedScreen = (props) => {
      const insets = useSafeAreaInsets();
      const headerHeight = useHeaderHeight();
      return (
        <View style={{ flex: 1, paddingTop: ROUTES_WITHOUT_BACK_HEADER.has(props.route.name) ? insets.top : headerHeight }}>
          <Screen {...props} />
        </View>
      );
    };
    botanicalScreens.set(Screen, WrappedScreen);
  }
  return botanicalScreens.get(Screen);
}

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
}) {
  const handleBackPress = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.navigate("Login");
  };

  return (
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
        let routeName = "Login";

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
            name: "Login",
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
    else if (routeName === "RoleSelection" || routeName === "Login") setRoleHomeRoute(null);
    guardProtectedRoute();
  };

  const showRoleFooter = ROLE_MAIN_FOOTER_ROUTES[roleHomeRoute]
    ?.has(currentRouteName);

  return (
    <SafeAreaProvider>
      <BotanicalBackdrop variant={currentRouteName === "Splash" ? "auth" : "dashboard"}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      {demo ? <SafeAreaView edges={["top"]} style={{ paddingHorizontal: 20, paddingVertical: 10, backgroundColor: "transparent" }}>
        <Text style={{ color: "#14532d", fontWeight: "700" }}>Demo access - {demo.role} - read-only</Text>
      </SafeAreaView> : null}
      <View style={{ flex: 1 }}>
      <View style={{ flex: 1, overflow: "hidden" }}>
      <NavigationContainer
        ref={navigationRef}
        theme={botanicalNavigationTheme}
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
              headerTitle: () => (
                <Text style={styles.stackHeaderTitle} numberOfLines={1}>
                  {route.name === "Orders" ? <OrdersHeaderTitle fallback={title} /> : title}
                </Text>
              ),
              headerTitleAlign: "center",
              headerBackVisible: false,
              headerBackTitle: "",
              headerTintColor: "#14532d",
              headerShadowVisible: false,
              headerTransparent: true,
              headerStyle: {
                backgroundColor: "transparent",
              },
              headerLeft: () => route.name === "Login" && !navigation.canGoBack()
                ? null
                : <StackHeaderLeft navigation={navigation} />,
              contentStyle: {
                backgroundColor: "transparent",
              },
            };
          }}
        >
          <Stack.Screen
            name="Dashboard"
            component={withBotanicalScreen(DashboardScreen)}
          />

          {/* AUTH */}
          <Stack.Screen name="DeleteAccount" component={withBotanicalScreen(AccountDeletionScreen)} />

          <Stack.Screen
            name="Splash"
            component={withBotanicalScreen(SplashScreen)}
          />

          <Stack.Screen
            name="Login"
            component={withBotanicalScreen(LoginScreen)}
          />

          <Stack.Screen
            name="Otp"
            component={withBotanicalScreen(OtpScreen)}
          />

          <Stack.Screen
            name="ProfileSetup"
            component={withBotanicalScreen(ProfileSetupScreen)}
          />

          <Stack.Screen
            name="RoleSelection"
            component={withBotanicalScreen(RoleSelectionScreen)}
          />
          <Stack.Screen
            name="Market"
            component={withBotanicalScreen(MarketScreen)}
          />

          <Stack.Screen
            name="NurseryDirectory"
            component={withBotanicalScreen(NurseryDirectoryScreen)}
          />

          <Stack.Screen
            name="Orders"
            component={withBotanicalScreen(OrdersScreen)}
          />

          {/* FARMER */}

          <Stack.Screen
            name="FarmerHome"
            component={withBotanicalScreen(FarmerHomeScreen)}
          />

          <Stack.Screen
            name="AddTreeListing"
            component={withBotanicalScreen(AddTreeListingScreen)}
          />

          <Stack.Screen
            name="FarmerProfile"
            component={withBotanicalScreen(FarmerProfileScreen)}
          />

          <Stack.Screen
            name="FarmerBids"
            component={withBotanicalScreen(FarmerBidsScreen)}
          />

          <Stack.Screen
            name="MyListings"
            component={withBotanicalScreen(MyListingsScreen)}
          />

          <Stack.Screen
            name="EditProfile"
            component={withBotanicalScreen(EditProfileScreen)}
          />

          <Stack.Screen
            name="ListingDetails"
            component={withBotanicalScreen(ListingDetailsScreen)}
          />

          <Stack.Screen
            name="Notifications"
            component={withBotanicalScreen(NotificationsScreen)}
          />

          <Stack.Screen
            name="Settings"
            component={withBotanicalScreen(SettingsScreen)}
          />

          <Stack.Screen
            name="FarmerMessages"
            component={withBotanicalScreen(FarmerMessagesScreen)}
          />

          {/* AADTI */}

          <Stack.Screen
            name="AadtiHome"
            component={withBotanicalScreen(AadtiHomeScreen)}
          />
          <Stack.Screen
            name="AadtiProfile"
            component={withBotanicalScreen(AadtiProfileScreen)}
          />
          <Stack.Screen
            name="AadtiEditProfile"
            component={withBotanicalScreen(AadtiEditProfileScreen)}
          />
          <Stack.Screen
            name="CreateBill"
            component={withBotanicalScreen(CreateBillScreen)}
          />

          <Stack.Screen
            name="Bills"
            component={withBotanicalScreen(AadtiBillsScreen)}
          />

          <Stack.Screen
            name="Farmers"
            component={withBotanicalScreen(AadtiFarmersScreen)}
          />

          <Stack.Screen
            name="WonDeals"
            component={withBotanicalScreen(AadtiWonDealsScreen)}
          />

          <Stack.Screen
            name="Reports"
            component={withBotanicalScreen(AadtiReportsScreen)}
          />

          <Stack.Screen
            name="BillSuccess"
            component={withBotanicalScreen(BillSuccessScreen)}
          />

          {/* CONTRACTOR */}

          <Stack.Screen
            name="ContractorHome"
            component={withBotanicalScreen(ContractorHomeScreen)}
          />

          <Stack.Screen
            name="ContractorBrowseListings"
            component={withBotanicalScreen(ContractorBrowseListingsScreen)}
          />

          <Stack.Screen
            name="ContractorListingDetails"
            component={withBotanicalScreen(ContractorListingDetailsScreen)}
          />

          <Stack.Screen
            name="PlaceBid"
            component={withBotanicalScreen(PlaceBidScreen)}
          />
          <Stack.Screen
            name="ContractorBids"
            component={withBotanicalScreen(ContractorBidsScreen)}
          />

          <Stack.Screen
            name="ContractorDeals"
            component={withBotanicalScreen(OrdersScreen)}
          />

          <Stack.Screen
            name="ContractorProfile"
            component={withBotanicalScreen(ContractorProfileScreen)}
          />

          <Stack.Screen
            name="ContractorMessages"
            component={withBotanicalScreen(ContractorMessagesScreen)}
          />

          <Stack.Screen
            name="ContractorEditProfile"
            component={withBotanicalScreen(ContractorEditProfileScreen)}
          />

          <Stack.Screen
            name="ContractorSettings"
            component={withBotanicalScreen(ContractorSettingsScreen)}
          />

          <Stack.Screen
            name="ContractorNotifications"
            component={withBotanicalScreen(ContractorNotificationsScreen)}
          />

          {/* NURSERY */}

          <Stack.Screen
            name="NurseryHome"
            component={withBotanicalScreen(NurseryHomeScreen)}
          />

          <Stack.Screen
            name="AddPlant"
            component={withBotanicalScreen(AddPlantScreen)}
          />

          <Stack.Screen
            name="PlantLocation"
            component={withBotanicalScreen(PlantLocationScreen)}
          />

          <Stack.Screen
            name="PlantPhotos"
            component={withBotanicalScreen(PlantPhotosScreen)}
          />

          <Stack.Screen
            name="PlantReview"
            component={withBotanicalScreen(PlantReviewScreen)}
          />

          <Stack.Screen
            name="PlantPublished"
            component={withBotanicalScreen(PlantPublishedScreen)}
          />

          <Stack.Screen
            name="NurseryListings"
            component={withBotanicalScreen(NurseryListingsScreen)}
          />

          <Stack.Screen
            name="NurseryOrders"
            component={withBotanicalScreen(OrdersScreen)}
          />

          <Stack.Screen
            name="NurseryMessages"
            component={withBotanicalScreen(NurseryMessagesScreen)}
          />

          <Stack.Screen
            name="NurseryProfile"
            component={withBotanicalScreen(NurseryProfileScreen)}
          />

          <Stack.Screen
            name="NurseryEarnings"
            component={withBotanicalScreen(NurseryEarningsScreen)}
          />

          <Stack.Screen
            name="NurseryEditProfile"
            component={withBotanicalScreen(NurseryEditProfileScreen)}
          />

          <Stack.Screen
            name="NurserySettings"
            component={withBotanicalScreen(NurserySettingsScreen)}
          />

          <Stack.Screen
            name="NurseryNotifications"
            component={withBotanicalScreen(NurseryNotificationsScreen)}
          />

          {/* TRANSPORTER */}

          <Stack.Screen
            name="TransporterHome"
            component={withBotanicalScreen(TransporterHomeScreen)}
          />

          <Stack.Screen name="TransporterTrips" component={withBotanicalScreen(TransporterTripsScreen)} />
          <Stack.Screen name="TransporterDeliveries" component={withBotanicalScreen(TransporterDeliveriesScreen)} />
          <Stack.Screen name="TransporterFuelReports" component={withBotanicalScreen(TransporterFuelReportsScreen)} />
          <Stack.Screen name="TransporterMessages" component={withBotanicalScreen(TransporterMessagesScreen)} />
          <Stack.Screen name="TransporterEarnings" component={withBotanicalScreen(TransporterEarningsScreen)} />
          <Stack.Screen name="TransporterProfile" component={withBotanicalScreen(TransporterProfileScreen)} />
          <Stack.Screen name="AddTrip" component={withBotanicalScreen(AddTripScreen)} />
          <Stack.Screen name="TransporterEditProfile" component={withBotanicalScreen(TransporterEditProfileScreen)} />
          <Stack.Screen name="TransporterSettings" component={withBotanicalScreen(TransporterSettingsScreen)} />
          <Stack.Screen
            name="TransporterNotifications"
            component={withBotanicalScreen(TransporterNotificationsScreen)}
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
      </BotanicalBackdrop>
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

  stackHeaderTitle: {
    flexShrink: 1,
    color: "#111827",
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },
loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eff6ee",
  },

});
