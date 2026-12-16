import BotanicalSurface from "../../components/BotanicalSurface";
import dashboardStyles from "../../components/dashboardStyles";
import { BotanicalCorner } from "../../components/BotanicalDetails";
import { DashboardActionIcon, DashboardSectionTitle } from "../../components/DashboardDetails";

import {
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
import { money } from "../../utils/dashboardData";

export default function TransporterHomeScreen({
    navigation,
}) {
    const dashboard = useDashboardData("Transporter");
    const { stats, metric } = dashboard;

    return (

        <View style={styles.container}>

            {/* HEADER */}
                <View style={styles.headerCard}>
                    <BotanicalCorner />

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
                            role="Transporter"
                            profileState={dashboard.profileState}
                            style={styles.traderName}
                        />
                        <TouchableOpacity
                            activeOpacity={0.75}
                            onPress={() => navigation.navigate("TransporterEditProfile")}
                        >
                            <Text style={styles.completeProfileLink}>Complete Profile</Text>
                        </TouchableOpacity>

                    </View>

                    <TouchableOpacity style={styles.headerAction} onPress={() =>
                            navigation.navigate(
                                "TransporterNotifications"
                            )
                        }
                    >

                        <Ionicons
                            name="notifications-outline"
                            size={28}
                            color="#166534"
                        />

                    </TouchableOpacity>

                </View>

            <View style={{ flex: 1 }}><ScrollView
                style={{ flex: 1 }}
                showsVerticalScrollIndicator={false}
                alwaysBounceVertical
                refreshControl={<RefreshControl refreshing={dashboard.isRefreshing} onRefresh={dashboard.refresh} colors={["#0f766e"]} tintColor="#0f766e" />}
                contentContainerStyle={{
                    paddingBottom: 24,
                }}
            >

{/* DELIVERY CARD */}
                <DashboardFeedback isLoading={dashboard.isLoading} errorMessage={dashboard.errorMessage} color="#0f766e" />
                <BotanicalSurface style={styles.deliveryCard}>

                    <View>

                        <Text style={styles.deliveryTitle}>
                            Today's Deliveries
                        </Text>

                        <Text style={styles.deliveryCount}>
                            {metric(`${stats.todayDeliveries} Trips`, "trips")}
                        </Text>

                        <Text style={styles.deliveryGrowth}>
                            {metric(`${stats.yesterdayDeliveries} deliveries yesterday`, "trips")}
                        </Text>

                    </View>

                    <Text style={styles.truckEmoji}>
                        🚚
                    </Text>

                </BotanicalSurface>

                {/* QUICK ACTIONS */}

                <DashboardSectionTitle>Quick Actions</DashboardSectionTitle>

                <View style={styles.actionsContainer}>

                    {/* ACTIVE TRIPS */}

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate(
                                "TransporterTrips"
                            )
                        }
                    >

                        <DashboardActionIcon name="car-outline" />

                        <Text style={styles.actionText}>
                            Active Trips
                        </Text>

                    </TouchableOpacity>

                    {/* DELIVERIES */}

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate(
                                "TransporterDeliveries"
                            )
                        }
                    >

                        <DashboardActionIcon name="albums-outline" />

                        <Text style={styles.actionText}>
                            Deliveries
                        </Text>

                    </TouchableOpacity>

                    {/* FUEL REPORTS */}

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate(
                                "TransporterFuelReports"
                            )
                        }
                    >

                        <DashboardActionIcon name="speedometer-outline" />

                        <Text style={styles.actionText}>
                            Fuel Reports
                        </Text>

                    </TouchableOpacity>

                    {/* MESSAGES */}

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate(
                                "TransporterMessages"
                            )
                        }
                    >

                        <DashboardActionIcon name="mail-outline" />

                        <Text style={styles.actionText}>
                            Messages
                        </Text>

                    </TouchableOpacity>

                    {/* MY ORDERS */}

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate("Orders")
                        }
                    >

                        <DashboardActionIcon name="receipt-outline" />

                        <Text style={styles.actionText}>
                            My Orders
                        </Text>

                    </TouchableOpacity>

                </View>

                {/* OVERVIEW */}
                <Text style={styles.sectionTitle}>
                    Overview
                </Text>

                <View style={styles.overviewContainer}>

                    <View style={styles.overviewCard}>

                        <Text style={styles.overviewNumber}>
                            {metric(stats.activeTrips, "trips")}
                        </Text>

                        <Text style={styles.overviewLabel}>
                            Active Trips
                        </Text>

                    </View>

                    <View style={styles.overviewCard}>

                        <Text style={styles.overviewNumber}>
                            {metric(stats.activeTrips, "trips")}
                        </Text>

                        <Text style={styles.overviewLabel}>
                            Pending Deliveries
                        </Text>

                    </View>

                    <View style={styles.overviewCard}>

                        <Text style={styles.overviewNumber}>
                            {metric(money(stats.tripEarnings), "trips")}
                        </Text>

                        <Text style={styles.overviewLabel}>
                            Total Earnings
                        </Text>

                    </View>

                    <View style={styles.overviewCard}>

                        <Text style={styles.overviewNumber}>
                            --
                        </Text>

                        <Text style={styles.overviewLabel}>
                            Drivers
                        </Text>

                    </View>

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
        backgroundColor: "transparent",
        paddingTop: 60,
    },

    headerCard: {
        backgroundColor: "#fcfffb",

        marginHorizontal: 20,
        marginTop: 18,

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
        width: 300,
        height: 100,
    },

    userSection: {
        paddingHorizontal: 20,
        marginTop: 5,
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

    deliveryCard: {
        backgroundColor: "#0f766e",
        margin: 20,
        borderRadius: 24,
        padding: 24,

        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    deliveryTitle: {
        color: "#fff",
        fontWeight: "600",
    },

    deliveryCount: {
        color: "#fff",
        fontSize: 34,
        fontWeight: "bold",
        marginTop: 10,
    },

    deliveryGrowth: {
        color: "#ccfbf1",
        marginTop: 10,
        fontWeight: "600",
    },

    truckEmoji: {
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
        color: "#0f766e",
    },

    overviewLabel: {
        marginTop: 8,
        color: "#555",
    },






    ...dashboardStyles,
});
