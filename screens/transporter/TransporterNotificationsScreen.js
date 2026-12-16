
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

export default function NurseryNotificationsScreen({
    navigation,
}) {

    const notifications = [

        {
            id: 1,
            icon: "car",
            color: "#16a34a",
            title: "New Trip Assigned",
            message: "Pickup has been assigned from Mohali Timber Yard.",
            time: "2 min ago",
        },

        {
            id: 2,
            icon: "location",
            color: "#2563eb",
            title: "Pickup Location Updated",
            message: "Pickup location has been changed by the customer.",
            time: "18 min ago",
        },

        {
            id: 3,
            icon: "cube",
            color: "#f59e0b",
            title: "Delivery Completed",
            message: "Order PW-204 delivered successfully.",
            time: "45 min ago",
        },

        {
            id: 4,
            icon: "cash",
            color: "#8b5cf6",
            title: "Trip Payment Received",
            message: "₹18,500 has been credited to your wallet.",
            time: "Today",
        },

        {
            id: 5,
            icon: "star",
            color: "#ef4444",
            title: "Customer Rating",
            message: "You received a 5★ rating for your delivery service.",
            time: "Yesterday",
        },

    ];

    return (

        <View style={styles.container}>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingBottom: 120,
                }}
            >

                {

                    notifications.map((item) => (

                        <TouchableOpacity
                            key={item.id}
                            style={styles.card}
                        >

                            <View
                                style={[
                                    styles.iconBox,
                                    {
                                        backgroundColor:
                                            item.color,
                                    },
                                ]}
                            >

                                <Ionicons
                                    name={item.icon}
                                    size={22}
                                    color="#fff"
                                />

                            </View>

                            <View
                                style={{
                                    flex: 1,
                                    marginLeft: 15,
                                }}
                            >

                                <Text style={styles.title}>
                                    {item.title}
                                </Text>

                                <Text style={styles.message}>
                                    {item.message}
                                </Text>

                                <Text style={styles.time}>
                                    {item.time}
                                </Text>

                            </View>

                        </TouchableOpacity>

                    ))

                }

            </ScrollView>

        </View>

    );

}

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: "transparent",
    },

    header: {

        backgroundColor: "#fcfffb",

        flexDirection: "row",

        justifyContent: "space-between",

        alignItems: "center",

        marginTop: 45,          // 👈 Page niche aa jayega

        marginHorizontal: 20,

        paddingHorizontal: 20,

        paddingVertical: 18,

        borderRadius: 22,

        shadowColor: "#000",

        shadowOffset: {
            width: 0,
            height: 2,
        },

        shadowOpacity: 0.08,

        shadowRadius: 6,

        elevation: 4,
    },

    headerTitle: {

        fontSize: 22,

        fontWeight: "bold",

        color: "#111",
    },

    card: {

        backgroundColor: "#fcfffb",

        marginHorizontal: 20,

        marginTop: 15,

        borderRadius: 18,

        padding: 16,

        flexDirection: "row",

        alignItems: "center",

        elevation: 2,
    },

    iconBox: {

        width: 52,

        height: 52,

        borderRadius: 14,

        justifyContent: "center",

        alignItems: "center",
    },

    title: {

        fontSize: 16,

        fontWeight: "700",

        color: "#111",
    },

    message: {

        fontSize: 14,

        color: "#666",

        marginTop: 4,

        lineHeight: 20,
    },

    time: {

        marginTop: 8,

        color: "#16a34a",

        fontWeight: "600",

        fontSize: 12,
    },

});