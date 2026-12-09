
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

import NurseryListingsSlider from "../../components/NurseryListingsSlider";

import useDashboardData from "../../hooks/useDashboardData";
import DashboardFeedback from "../../components/DashboardFeedback";
import { getDisplayPrice } from "../../utils/popwoodApi";

export default function ContractorHomeScreen({

    navigation,

}) {
    const dashboard = useDashboardData("Contractor");
    const { dashboardData } = dashboard;
    const rate = dashboardData.primary_rate;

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
                            role="Contractor"
                            profileState={dashboard.profileState}
                            style={styles.traderName}
                        />
                        <TouchableOpacity
                            activeOpacity={0.75}
                            onPress={() => navigation.navigate("ContractorEditProfile")}
                        >
                            <Text style={styles.completeProfileLink}>Complete Profile</Text>
                        </TouchableOpacity>

                    </View>

                    <TouchableOpacity
                        onPress={() =>
                            navigation.navigate(
                                "ContractorNotifications"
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
                refreshControl={<RefreshControl refreshing={dashboard.isRefreshing} onRefresh={dashboard.refresh} colors={["#7c2d12"]} tintColor="#7c2d12" />}
                contentContainerStyle={{
                    paddingBottom: 24,
                }}
            >

{/* MARKET CARD */}
                <DashboardFeedback isLoading={dashboard.isLoading} errorMessage={dashboard.errorMessage} />
                <TouchableOpacity
                    style={styles.marketCard}
                    activeOpacity={0.88}
                    onPress={() => navigation.navigate("Market")}
                >

                    <View style={{ flex: 1 }}>

                        <Text style={styles.marketTitle}>
                            Market Insights
                        </Text>

                        <Text style={styles.marketSub}>
                            {rate.title}
                        </Text>

                        <Text style={styles.marketPrice} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>
                            {getDisplayPrice(rate)}
                        </Text>


                    </View>

                    <Text style={styles.woodEmoji}>
                        🪵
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

                    {/* Browse Listings */}

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate(
                                "ContractorBrowseListings"
                            )
                        }
                    >

                        <Text style={styles.actionEmoji}>
                            🔎
                        </Text>

                        <Text style={styles.actionText}>
                            Browse Listings
                        </Text>

                    </TouchableOpacity>

                    {/* My Bids */}

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate(
                                "ContractorBids"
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

                    {/* My Orders */}

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() =>
                            navigation.navigate("Orders")
                        }
                    >

                        <Text style={styles.actionEmoji}>
                            🤝
                        </Text>

                        <Text style={styles.actionText}>
                            My Orders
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
        paddingTop: 60,
    },

    headerCard: {
        backgroundColor: "#fff",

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
        marginTop: 20,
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

    marketCard: {
        backgroundColor: "#7c2d12",
        margin: 20,
        borderRadius: 24,
        padding: 24,

        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    marketTitle: {
        color: "#fff",
        fontWeight: "600",
    },

    marketSub: {
        color: "#ddd",
        marginTop: 6,
    },

    marketPrice: {
        color: "#fff",
        fontSize: 34,
        fontWeight: "bold",
        marginTop: 10,
    },

    woodEmoji: {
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
        backgroundColor: "#fff",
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





});
