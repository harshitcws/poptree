import BotanicalSurface from "../../components/BotanicalSurface";
import React, {
    useEffect,
    useState,
} from "react";

import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import {
    subscribeToNurseryOrders,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";

const money = (value) =>
    `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function NurseryEarningsScreen() {
    const [orders, setOrders] = useState([]);

    useEffect(() => {
        return subscribeToNurseryOrders(
            setOrders,
            (error) =>
                Alert.alert(
                    "Could not load earnings",
                    getFirebaseErrorMessage(error)
                )
        );
    }, []);

    const completed = orders.filter(
        (order) => order.status === "completed"
    );
    const earnings = completed.reduce(
        (sum, order) =>
            sum + Number(order.totalAmount || 0),
        0
    );

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
        >
            <BotanicalSurface style={styles.totalCard}>
                <Text style={styles.totalLabel}>
                    Total Earnings
                </Text>
                <Text style={styles.totalAmount}>
                    {money(earnings)}
                </Text>
            </BotanicalSurface>

            <View style={styles.card}>
                <Text style={styles.label}>
                    Completed Orders
                </Text>
                <Text style={styles.amount}>
                    {completed.length}
                </Text>
            </View>

            <Text style={styles.sectionTitle}>
                Completed Payments
            </Text>

            {completed.length === 0 ? (
                <View style={styles.paymentCard}>
                    <Text style={styles.paymentText}>
                        Completed nursery orders will appear here.
                    </Text>
                </View>
            ) : null}

            {completed.map((order) => (
                <View style={styles.paymentCard} key={order.id}>
                    <View style={styles.paymentInfo}>
                        <Text style={styles.paymentText}>
                            {order.plantType} - {order.variety}
                        </Text>
                        <Text style={styles.buyerText}>
                            {order.buyerName}
                        </Text>
                    </View>
                    <Text style={styles.paymentAmount}>
                        + {money(order.totalAmount)}
                    </Text>
                </View>
            ))}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "transparent",
    },
    content: {
        padding: 20,
        paddingBottom: 50,
    },
    totalCard: {
        backgroundColor: "#166534",
        borderRadius: 20,
        padding: 25,
        alignItems: "center",
        marginBottom: 20,
    },
    totalLabel: {
        color: "#fff",
        fontSize: 16,
    },
    totalAmount: {
        color: "#fff",
        fontSize: 34,
        fontWeight: "bold",
        marginTop: 10,
    },
    card: {
        backgroundColor: "#fcfffb",
        borderRadius: 15,
        padding: 18,
        marginBottom: 15,
    },
    label: {
        color: "#555",
    },
    amount: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#166534",
        marginTop: 8,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: "bold",
        marginTop: 20,
        marginBottom: 15,
    },
    paymentCard: {
        backgroundColor: "#fcfffb",
        borderRadius: 15,
        padding: 18,
        marginBottom: 12,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    paymentInfo: {
        flex: 1,
        marginRight: 12,
    },
    paymentText: {
        fontWeight: "600",
    },
    buyerText: {
        color: "#64748b",
        marginTop: 5,
    },
    paymentAmount: {
        color: "#166534",
        fontWeight: "bold",
    },
});