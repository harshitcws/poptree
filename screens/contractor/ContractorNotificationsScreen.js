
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
            icon: "hammer",
            color: "#ea580c",
            title: "New Construction Project",
            message: "A new wood construction project has been assigned.",
            time: "2 min ago",
        },

        {
            id: 2,
            icon: "cube",
            color: "#2563eb",
            title: "Wood Delivery Arrived",
            message: "Your timber order has been delivered successfully.",
            time: "15 min ago",
        },

        {
            id: 3,
            icon: "cash",
            color: "#16a34a",
            title: "Payment Received",
            message: "₹3,80,000 payment has been credited.",
            time: "1 hour ago",
        },

        {
            id: 4,
            icon: "document-text",
            color: "#8b5cf6",
            title: "Quotation Approved",
            message: "Your project quotation has been approved.",
            time: "Today",
        },

        {
            id: 5,
            icon: "star",
            color: "#ef4444",
            title: "Client Review",
            message: "You received a 5★ rating from your client.",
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