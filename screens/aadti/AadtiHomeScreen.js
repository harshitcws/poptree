import BotanicalSurface from "../../components/BotanicalSurface";
import dashboardStyles from "../../components/dashboardStyles";
import { BotanicalCorner } from "../../components/BotanicalDetails";
import { DashboardActionIcon, DashboardSectionTitle } from "../../components/DashboardDetails";

import {
    Dimensions,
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

import {
    BarChart,
} from "react-native-chart-kit";


import {
    logoutAndRedirectToRoleSelection,
} from "../../utils/userRoleSession";
const screenWidth =
    Dimensions.get("window").width;

export default function AadtiHomeScreen({
    navigation,
}) {
    const dashboard = useDashboardData("Aadti");
    const { stats, metric } = dashboard;

    const chartData = {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        datasets: [
            {
                data: stats.weeklyAmounts,
            },
        ],
    };
    const chartConfig = {
        backgroundGradientFrom: "#ffffff",
        backgroundGradientTo: "#ffffff",

        decimalPlaces: 0,

        color: (opacity = 1) =>
            `rgba(22,101,52,${opacity})`,

        labelColor: () => "#333",

        style: {
            borderRadius: 16,
        },

        propsForBackgroundLines: {
            stroke: "#e5e7eb",
        },
    };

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
                            role="Aadti"
                            profileState={dashboard.profileState}
                            style={styles.traderName}
                        />
                        <TouchableOpacity
                            activeOpacity={0.75}
                            onPress={() => navigation.navigate("AadtiEditProfile")}
                        >
                            <Text style={styles.completeProfileLink}>Complete Profile</Text>
                        </TouchableOpacity>

                    </View>

                    <TouchableOpacity style={styles.headerAction} onPress={() =>
                            logoutAndRedirectToRoleSelection(
                                navigation
                            )
                        }
                    >

                        <Ionicons
                            name="log-out-outline"
                            size={28}
                            color="#166534"
                        />

                    </TouchableOpacity>

                </View>

            <View style={{ flex: 1 }}><ScrollView
                style={{ flex: 1 }}
                showsVerticalScrollIndicator={false}
                alwaysBounceVertical
                refreshControl={<RefreshControl refreshing={dashboard.isRefreshing} onRefresh={dashboard.refresh} colors={["#166534"]} tintColor="#166534" />}
                contentContainerStyle={{
                    paddingBottom: 24,
                }}
            >

{/* BALANCE CARD */}
                <DashboardFeedback isLoading={dashboard.isLoading} errorMessage={dashboard.errorMessage} />

                <BotanicalSurface style={styles.balanceCard}>

                    <View>

                        <Text style={styles.balanceTitle}>
                            Today's Balance
                        </Text>

                        <View style={styles.balanceRow}>

                            <Text style={styles.balanceAmount}>
                                {metric(money(stats.todayBalance), "bills")}
                            </Text>

                            <Ionicons
                                name="eye-outline"
                                size={28}
                                color="#fff"
                                style={{ marginLeft: 10 }}
                            />

                        </View>

                        <Text style={styles.balanceGrowth}>
                            {metric(`Yesterday: ${money(stats.yesterdayBalance)}`, "bills")}
                        </Text>

                    </View>

                    <View style={styles.rupeeCircle}>

                        <Text style={styles.rupeeText}>
                            ₹
                        </Text>

                    </View>

                </BotanicalSurface>

                {/* STATS */}

                <View style={styles.statsContainer}>

                    {/* Today's Bills */}

                    <View style={styles.statCard}>

                        <View>
                            <Text style={styles.cardTitle}>
                                Today's Bills
                            </Text>

                            <Text style={styles.cardValue}>
                                {metric(stats.todayBills, "bills")}
                            </Text>
                        </View>

                        <View style={styles.iconCircle}>
                            <Ionicons
                                name="document-text-outline"
                                size={22}
                                color="#444"
                            />
                        </View>

                    </View>

                    {/* Commission */}

                    <View style={styles.statCard}>

                        <View>
                            <Text style={styles.cardTitle}>
                                Total Commission
                            </Text>

                            <Text style={styles.cardValue}>
                                {metric(money(stats.commission), "bills")}
                            </Text>
                        </View>

                        <View style={styles.iconCircle}>
                            <Ionicons
                                name="cash-outline"
                                size={22}
                                color="#444"
                            />
                        </View>

                    </View>

                    {/* Farmers */}

                    <View style={styles.statCard}>

                        <View>
                            <Text style={styles.cardTitle}>
                                Farmers
                            </Text>

                            <Text style={styles.cardValue}>
                                {metric(stats.farmers, "bills")}
                            </Text>
                        </View>

                        <View style={styles.iconCircle}>
                            <Ionicons
                                name="person-outline"
                                size={22}
                                color="#444"
                            />
                        </View>

                    </View>

                    {/* Pending */}

                    <View style={styles.statCard}>

                        <View>
                            <Text style={styles.cardTitle}>
                                Pending Bills
                            </Text>

                            <Text style={styles.cardValue}>
                                {metric(stats.pendingBills, "bills")}
                            </Text>
                        </View>

                        <View style={styles.iconCircle}>
                            <Ionicons
                                name="time-outline"
                                size={22}
                                color="#444"
                            />
                        </View>

                    </View>

                </View>

                {/* QUICK ACTIONS */}

                <DashboardSectionTitle>Quick Actions</DashboardSectionTitle>

                <View style={styles.actionsContainer}>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate(
                                "CreateBill"
                            )
                        }
                    >

                        <DashboardActionIcon name="receipt-outline" />

                        <Text style={styles.actionText}>
                            Create Bill
                        </Text>

                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate(
                                "Bills"
                            )
                        }
                    >

                        <DashboardActionIcon name="clipboard-outline" />

                        <Text style={styles.actionText}>
                            Bills
                        </Text>

                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate(
                                "Farmers"
                            )
                        }
                    >

                        <DashboardActionIcon name="people-outline" />

                        <Text style={styles.actionText}>
                            Farmers
                        </Text>

                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate("Orders")
                        }
                    >

                        <DashboardActionIcon name="handshake-outline" />

                        <Text style={styles.actionText}>
                            My Orders
                        </Text>

                    </TouchableOpacity>

                </View>

                {/* WEEKLY OVERVIEW */}

                <View style={styles.weeklyHeader}>

                    <Text style={styles.sectionTitle}>
                        This Week Overview
                    </Text>

                    <TouchableOpacity
                        onPress={() =>
                            navigation.navigate(
                                "Reports"
                            )
                        }
                    >

                        <Text style={styles.viewAll}>
                            View All
                        </Text>

                    </TouchableOpacity>

                </View>
                <View style={styles.chartContainer}>
                    {dashboard.loaded.bills ? (
                    <BarChart
                        data={chartData}
                        width={screenWidth - 100}
                        height={220}
                        yAxisLabel="₹"
                        fromZero
                        chartConfig={chartConfig}
                        style={{
                            marginVertical: 8,
                            borderRadius: 16,
                        }}
                    />
                    ) : <Text style={{ height: 236, textAlign: "center", textAlignVertical: "center", color: "#666" }}>{dashboard.isLoading ? "Loading reports..." : "Reports unavailable"}</Text>}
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

    welcomeText: {
        fontSize: 16,
        color: "#666",
    },

    traderName: {
        fontSize: 20,
        fontWeight: "700",
        color: "#111",
        marginTop: 3,
    },

    balanceCard: {
        backgroundColor: "#0D5B2A",

        marginHorizontal: 20,
        marginTop: 20,

        borderRadius: 22,

        padding: 25,

        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    balanceTitle: {
        color: "#fff",
        fontSize: 18,
    },

    balanceRow: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 10,
    },

    balanceAmount: {
        color: "#fff",
        fontSize: 40,
        fontWeight: "700",
    },

    balanceGrowth: {
        color: "#FFD166",
        marginTop: 10,
        fontSize: 16,
        fontWeight: "600",
    },

    rupeeCircle: {
        width: 90,
        height: 90,
        borderRadius: 45,

        backgroundColor: "#F7C948",

        justifyContent: "center",
        alignItems: "center",
    },

    rupeeText: {
        fontSize: 45,
        fontWeight: "bold",
        color: "#0D5B2A",
    },


    /////////////////

    statsContainer: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        marginTop: 10,
    },

    statCard: {
        width: "48%",
        backgroundColor: "#fcfffb",

        borderRadius: 18,

        padding: 18,
        marginBottom: 15,

        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",

        borderWidth: 1,
        borderColor: "#eee",
    },

    cardTitle: {
        fontSize: 14,
        color: "#555",
    },

    cardValue: {
        fontSize: 28,
        fontWeight: "700",
        color: "#111",
        marginTop: 8,
    },

    iconCircle: {
        width: 42,
        height: 42,

        borderRadius: 21,

        borderWidth: 1,
        borderColor: "#ddd",

        justifyContent: "center",
        alignItems: "center",
    },
    //////////////////////////////

    container: {
        flex: 1,
        backgroundColor: "transparent",
        paddingTop: 20,
    },

    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 20,
    },

    logoImage: {
        width: 120,
        height: 40,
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



    // statCard: {
    //     width: "47%",
    //     backgroundColor: "#fcfffb",
    //     borderRadius: 18,
    //     padding: 20,
    //     marginBottom: 16,
    // },
    /////////////////////////

    sectionTitle: {
        fontSize: 22,
        fontWeight: "bold",
        marginBottom: 20,
        paddingHorizontal: 20,
        color: "#111",
    },

    actionsContainer: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        marginBottom: 20,
    },

    actionCard: {
        width: "22%",

        backgroundColor: "#fcfffb",

        borderRadius: 15,

        paddingVertical: 15,

        alignItems: "center",

        borderWidth: 1,
        borderColor: "#e5e5e5",
    },

    actionText: {
        marginTop: 8,
        fontSize: 12,
        fontWeight: "600",
        textAlign: "center",
        color: "#222",
    },

    //////// overview //////////
    weeklyHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 20,
        marginTop: 10,
        marginBottom: 10,
    },

    viewAll: {
        color: "#166534",
        fontWeight: "700",
        fontSize: 14,
    },

    chartContainer: {
        backgroundColor: "#fcfffb",

        marginHorizontal: 20,
        marginBottom: 100,

        borderRadius: 20,

        paddingVertical: 15,
        paddingHorizontal: 10,

        borderWidth: 1,
        borderColor: "#eee",

        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.05,
        shadowRadius: 5,

        elevation: 2,
    },

    ///////// bottom nav //////////






    ...dashboardStyles,
});
