
import { useEffect, useState } from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { subscribeToRoleNotifications } from "../../utils/firestoreData";

export default function FarmerNotificationsScreen({
    navigation,
}) {

    const [notifications, setNotifications] = useState([]);
    useEffect(() => subscribeToRoleNotifications("Farmer", setNotifications), []);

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
                            onPress={() => {
                                if (item.type === "tree_bid") navigation.navigate("FarmerBids");
                            }}
                        >

                            <View
                                style={[
                                    styles.iconBox,
                                    {
                                        backgroundColor:
                                            item.type === "tree_bid" ? "#166534" : "#64748b",
                                    },
                                ]}
                            >

                                <Ionicons
                                    name={item.type === "tree_bid" ? "cash" : "notifications"}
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
                                    {item.status === "pending" ? "New bid" : item.status}
                                </Text>

                            </View>

                        </TouchableOpacity>

                    ))

                }
                {notifications.length === 0 ? <Text style={styles.message}>No notifications yet.</Text> : null}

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

        marginTop: 45,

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
