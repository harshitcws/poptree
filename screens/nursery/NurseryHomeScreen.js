import { BotanicalArtwork } from "../../components/BotanicalSurface";
import dashboardStyles from "../../components/dashboardStyles";
import { BotanicalCorner } from "../../components/BotanicalDetails";
import { DashboardActionIcon, DashboardSectionTitle } from "../../components/DashboardDetails";
import MarketRateBanner from "../../components/MarketRateBanner";

import { useEffect, useRef } from "react";
import {
    Alert,
    ScrollView,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    Image,
    View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import CurrentProfileName from "../../components/CurrentProfileName";

import useDashboardData from "../../hooks/useDashboardData";
import DashboardFeedback from "../../components/DashboardFeedback";
import { getNurseryPreferences } from "../../utils/nurseryPreferences";

export default function NurseryHomeScreen({
    navigation,
}) {
    const dashboard = useDashboardData("Nursery");
    const { stats, metric } = dashboard;
    const previousOrders = useRef(null);

    useEffect(() => {
        if (!dashboard.loaded.nurserySeller || !dashboard.currentUserId) return;
        const orders = dashboard.orders.filter((order) => order.sellerId === dashboard.currentUserId);
        const current = new Map(orders.map((order) => [order.id, order.status]));
        if (previousOrders.current) {
            const newlyBooked = orders.find((order) => !previousOrders.current.has(order.id));
            const updated = orders.find((order) => previousOrders.current.has(order.id)
                && previousOrders.current.get(order.id) !== order.status);
            const notification = newlyBooked
                ? { title: "New plant booking", message: `${newlyBooked.buyerName || "A customer"} booked ${newlyBooked.quantity} ${newlyBooked.variety || newlyBooked.productName || "plants"}.` }
                : updated
                    ? { title: "Booking updated", message: `A booking for ${updated.variety || updated.productName || "plants"} is now ${updated.status}.` }
                    : null;
            if (notification) {
                getNurseryPreferences().then((preferences) => {
                    if (!preferences.notifications) return;
                    Alert.alert(notification.title, notification.message, [
                        { text: "Later" },
                        { text: "View orders", onPress: () => navigation.navigate("Orders") },
                    ]);
                });
            }
        }
        previousOrders.current = current;
    }, [dashboard.loaded.nurserySeller, dashboard.currentUserId, dashboard.orders, navigation]);

    return (

        <View style={styles.container}>

            {/* Keep the nursery dashboard header fixed while the content scrolls. */}
            <View style={styles.headerCard}>
                    <BotanicalCorner />
                <Image
                    source={require("../../assets/images/PopTree_logo.png")}
                    style={styles.headerLogo}
                    resizeMode="contain"
                />

                <View style={{ flex: 1, marginLeft: 15 }}>
                    <Text style={styles.welcomeText}>Welcome Back,</Text>
                    <CurrentProfileName
                        role="Nursery"
                        profileState={dashboard.profileState}
                        style={styles.traderName}
                    />
                    <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => navigation.navigate("NurseryEditProfile")}
                    >
                        <Text style={styles.completeProfileLink}>Complete Profile</Text>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity style={styles.headerAction}
                    accessibilityRole="button"
                    accessibilityLabel="Notifications"
                    onPress={() => navigation.navigate("NurseryNotifications")}
                >
                    <Ionicons name="notifications-outline" size={28} color="#166534" />
                </TouchableOpacity>
            </View>

            <View style={{ flex: 1 }}><ScrollView
                style={{ flex: 1 }}
                showsVerticalScrollIndicator={false}
                alwaysBounceVertical
                refreshControl={<RefreshControl refreshing={dashboard.isRefreshing} onRefresh={dashboard.refresh} colors={["#166534"]} tintColor="#166534" />}
                contentContainerStyle={{ paddingBottom: 24 }}
            >
                <MarketRateBanner rate={dashboard.dashboardData.primary_rate} onPress={() => navigation.navigate("Market")} />
                {/* ORDERS CARD */}
                <DashboardFeedback isLoading={dashboard.isLoading} errorMessage={dashboard.errorMessage} />
                <TouchableOpacity
                    style={[styles.orderCard, { overflow: "hidden" }]}
                    activeOpacity={0.88}
                    onPress={() => navigation.navigate("Orders")}
                ><BotanicalArtwork />

                    <View>

                        <Text style={styles.orderTitle}>
                            Today's Plant Orders
                        </Text>

                        <Text style={styles.orderCount}>
                            {metric(`${stats.todayOrders} Orders`, "nurserySeller")}
                        </Text>

                        <Text style={styles.orderLink}>
                            View Details →
                        </Text>

                    </View>

                    <Text style={styles.plantEmoji}>
                        🌱
                    </Text>

                </TouchableOpacity>

                {/* QUICK ACTIONS */}
                <DashboardSectionTitle>Quick Actions</DashboardSectionTitle>

                <View style={styles.actionsContainer}>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate(
                                "AddPlant"
                            )
                        }
                    >
                        <DashboardActionIcon name="flower-outline" />

                        <Text style={styles.actionText}>
                            Add Plant Listing
                        </Text>

                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate(
                                "NurseryListings"
                            )
                        }
                    >
                        <DashboardActionIcon name="albums-outline" />

                        <Text style={styles.actionText}>
                            My Listings
                        </Text>

                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate("Orders")
                        }
                    >

                        <DashboardActionIcon name="cart-outline" />

                        <Text style={styles.actionText}>
                            Orders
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
headerCard: {
        backgroundColor: "#fcfffb",

        marginHorizontal: 20,
        marginTop: 50,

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

    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 20,
    },

    logoImage: {
        width: 300,
        height: 100,
    },

    userSection: {
        paddingHorizontal: 20,
        marginTop: 10,
    },

    greeting: {
        color: "#555",
        fontSize: 15,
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

    orderCard: {
        backgroundColor: "#166534",
        margin: 20,
        borderRadius: 24,
        padding: 24,

        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    orderTitle: {
        color: "#fff",
        fontWeight: "600",
    },

    orderCount: {
        color: "#fff",
        fontSize: 34,
        fontWeight: "bold",
        marginTop: 10,
    },

    orderLink: {
        color: "#bbf7d0",
        marginTop: 10,
        fontWeight: "600",
    },

    plantEmoji: {
        fontSize: 62,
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
        backgroundColor: "#fcfffb",
        borderRadius: 18,
        padding: 22,
        alignItems: "center",
        marginBottom: 16,
    },

    actionEmoji: {
        fontSize: 32,
    },

    actionText: {
        marginTop: 10,
        textAlign: "center",
        fontWeight: "600",
    },

    overviewContainer: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        marginBottom: 120,
    },

    overviewCard: {
        width: "47%",
        backgroundColor: "#fcfffb",
        borderRadius: 18,
        padding: 20,
        marginBottom: 16,
    },

    overviewNumber: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#166534",
    },

    overviewLabel: {
        marginTop: 8,
        color: "#555",
    },

    bottomNav: {
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,

        backgroundColor: "#fcfffb",

        flexDirection: "row",
        justifyContent: "space-around",
        alignItems: "center",

        paddingTop: 12,
        minHeight: 75,

        borderTopLeftRadius: 25,
        borderTopRightRadius: 25,

        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: -2,
        },
        shadowOpacity: 0.08,
        shadowRadius: 6,

        elevation: 12,
    },

    navItem: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 8,
    },

    activeNavText: {
        color: "#166534",
        fontWeight: "bold",
        marginTop: 4,
        fontSize: 12,
    },

    navText: {
        marginTop: 4,
        color: "#777",
        fontSize: 12,
    },

    activeNavButton: {
        width: 65,
        height: 65,
        borderRadius: 35,

        backgroundColor: "#166534",

        justifyContent: "center",
        alignItems: "center",

        marginTop: -40,
    },

    ...dashboardStyles,
});
