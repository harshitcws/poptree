import {
    useEffect,
    useRef,
} from "react";
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    Image,
    View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import CurrentProfileName from "../../components/CurrentProfileName";

import NurseryListingsSlider from "../../components/NurseryListingsSlider";

import useDashboardData from "../../hooks/useDashboardData";
import DashboardFeedback from "../../components/DashboardFeedback";
import { getDisplayPrice } from "../../utils/popwoodApi";

// Temporarily hide only this shortcut; keep the bids screen and other entry points.
const SHOW_MY_BIDS_QUICK_ACTION = false;

export default function FarmerHomeScreen({

    navigation,

}) {
    const dashboard = useDashboardData("Farmer");
    const { dashboardData, isLoading, isRefreshing } = dashboard;
    const priorPendingBids = useRef(null);

    useEffect(() => {
        if (!dashboard.loaded.bids) return;
        const activeBids = dashboard.stats.activeBids;
        if (priorPendingBids.current !== null && activeBids > priorPendingBids.current) {
            Alert.alert(
                "New bid received",
                "A contractor placed a bid on your tree listing.",
                [{ text: "Later" }, { text: "View bids", onPress: () => navigation.navigate("FarmerBids") }]
            );
        }
        priorPendingBids.current = activeBids;
    }, [dashboard.loaded.bids, dashboard.stats.activeBids, navigation]);

    const rate = dashboardData.primary_rate;
    const ratePrice = getDisplayPrice(rate);

    return (

        <View style={styles.container}>

            {/* HEADER */}
                <View style={styles.headerCard}>

                    <Image
                        source={require("../../assets/images/PopTree_logo.png")}
                        style={styles.headerLogo}
                        resizeMode="contain"
                    />

                    <View style={{ flex: 1, marginLeft: 15 }}>

                        <Text style={styles.welcomeText}>
                            Welcome Back,
                        </Text>

                        <CurrentProfileName
                            role="Farmer"
                            profileState={dashboard.profileState}
                            style={styles.traderName}
                        />
                        <TouchableOpacity
                            activeOpacity={0.75}
                            onPress={() => navigation.navigate("EditProfile")}
                        >
                            <Text style={styles.completeProfileLink}>Complete Profile</Text>
                        </TouchableOpacity>

                    </View>

                    {isLoading ? (
                        <ActivityIndicator
                            color="#166534"
                            size="small"
                        />
                    ) : (
                        <TouchableOpacity
                            onPress={() =>
                                navigation.navigate(
                                    "Notifications"
                                )
                            }
                        >

                            <Ionicons
                                name="notifications-outline"
                                size={28}
                                color="#166534"
                            />

                        </TouchableOpacity>
                    )}

                </View>

            <View style={{ flex: 1 }}><ScrollView
                style={{ flex: 1 }}
                showsVerticalScrollIndicator={false}
                alwaysBounceVertical
                refreshControl={
                    <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={dashboard.refresh}
                        colors={["#14532d"]}
                        tintColor="#14532d"
                    />
                }
                contentContainerStyle={{
                    paddingBottom: 24,
                }}
            >

{/* PRICE CARD */}
                <DashboardFeedback errorMessage={dashboard.errorMessage} />
                <TouchableOpacity
                    style={styles.priceCard}
                    activeOpacity={0.88}
                    onPress={() => navigation.navigate("Market")}
                >

                    <Text style={styles.cardTitle}>
                        {rate.title}
                    </Text>

                    <Text style={styles.price} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.78}>
                        {ratePrice}
                    </Text>


                </TouchableOpacity>

                <NurseryListingsSlider
                    navigation={navigation}
                    data={dashboard.nurseries}
                    isLoading={dashboard.isLoading && !dashboard.loaded.nurseries}
                    errorMessage={dashboard.errors.nurseries ? "Could not refresh nursery listings." : ""}
                />

                {/* QUICK ACTIONS */}
                <Text style={styles.sectionTitle}>
                    Quick Actions
                </Text>

                <View style={styles.actionsContainer}>

                    {/* ADD TREE LISTING */}
                    <TouchableOpacity
                        style={styles.actionCard}

                        onPress={() =>
                            navigation.navigate(
                                "AddTreeListing"
                            )
                        }
                    >

                        <Text style={styles.actionEmoji}>
                            🌳
                        </Text>

                        <Text style={styles.actionText}>
                            Add Tree Listing
                        </Text>

                    </TouchableOpacity>

                    {/* MY LISTINGS */}
                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate("MyListings")
                        }
                    >

                        <Text style={styles.actionEmoji}>
                            📦
                        </Text>

                        <Text style={styles.actionText}>
                            My Listings
                        </Text>

                    </TouchableOpacity>

                    {/* MY BIDS */}
                    {SHOW_MY_BIDS_QUICK_ACTION && (
                        <TouchableOpacity
                            style={styles.actionCard}

                            onPress={() =>
                                navigation.navigate(
                                    "FarmerBids"
                                )
                            }
                        >
                            <Text style={styles.actionEmoji}>
                                💰
                            </Text>

                            <Text style={styles.actionText}>
                                My Bids
                            </Text>

                        </TouchableOpacity>
                    )}

                    {/* MY BOOKING */}
                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate("Orders")
                        }
                    >
                        <Text style={styles.actionEmoji}>
                            🧾
                        </Text>

                        <Text style={styles.actionText}>
                            My Booking
                        </Text>
                    </TouchableOpacity>

                </View>

            </ScrollView></View>


        </View>
    );
}

const styles = StyleSheet.create({

    
    headerLogo: {
        width: 34,
        height: 34,
        borderRadius: 8,
    },


  completeProfileLink: {
    color: "#166534",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 4,
  },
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

    logoImage: {
        width: 180,
        height: 70,
    },

    userSection: {
        paddingHorizontal: 20,
        marginTop: 20,
    },

    greeting: {
        color: "#555",
        fontSize: 16,
    },

    userName: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#111",
        marginTop: 5,
    },

    location: {
        marginTop: 8,
        color: "#777",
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
        fontSize: 32,
        fontWeight: "bold",
        marginTop: 10,
        flexShrink: 1,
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

    actionEmoji: {
        fontSize: 32,
    },

    actionText: {
        marginTop: 10,
        textAlign: "center",
        fontWeight: "600",
        color: "#111",
    },

    overviewCard: {
        backgroundColor: "#fff",
        marginHorizontal: 20,
        marginBottom: 16,
        borderRadius: 18,
        padding: 22,
        elevation: 2,
    },

    overviewNumber: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#14532d",
    },

    overviewLabel: {
        marginTop: 8,
        color: "#555",
    },






});
