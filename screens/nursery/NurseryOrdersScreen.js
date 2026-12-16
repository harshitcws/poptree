import React, {
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import {
    subscribeToNurseryOrders,
    updateNurseryOrderStatus,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";

const money = (value) =>
    `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function NurseryOrdersScreen() {
    const [orders, setOrders] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [busyOrderId, setBusyOrderId] = useState("");

    useEffect(() => {
        return subscribeToNurseryOrders(
            (items) => {
                setOrders(items);
                setIsLoading(false);
            },
            (error) => {
                setIsLoading(false);
                Alert.alert(
                    "Could not load orders",
                    getFirebaseErrorMessage(error)
                );
            }
        );
    }, []);

    const changeStatus = async (order, status) => {
        setBusyOrderId(order.id);

        try {
            await updateNurseryOrderStatus(order, status);
        } catch (error) {
            Alert.alert(
                "Could not update order",
                getFirebaseErrorMessage(error)
            );
        } finally {
            setBusyOrderId("");
        }
    };

    if (isLoading) {
        return (
            <View style={styles.centerState}>
                <ActivityIndicator
                    size="large"
                    color="#166534"
                />
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
        >
            {orders.length === 0 ? (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>
                        No nursery orders
                    </Text>
                    <Text style={styles.emptyText}>
                        New plant bookings will appear here.
                    </Text>
                </View>
            ) : (
                orders.map((order) => (
                    <View style={styles.card} key={order.id}>
                        <Text style={styles.orderTitle}>
                            {order.plantType} - {order.variety}
                        </Text>
                        <Text style={styles.detail}>
                            Buyer: {order.buyerName}
                        </Text>
                        <Text style={styles.detail}>
                            Quantity: {order.quantity}
                        </Text>
                        <Text style={styles.amount}>
                            {money(order.totalAmount)}
                        </Text>
                        <Text style={styles.status}>
                            {order.status}
                        </Text>

                        {order.status === "pending" ? (
                            <View style={styles.actions}>
                                <TouchableOpacity
                                    style={styles.confirmButton}
                                    disabled={Boolean(busyOrderId)}
                                    onPress={() =>
                                        changeStatus(
                                            order,
                                            "confirmed"
                                        )
                                    }
                                >
                                    <Text style={styles.buttonText}>
                                        Confirm
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.cancelButton}
                                    disabled={Boolean(busyOrderId)}
                                    onPress={() =>
                                        changeStatus(
                                            order,
                                            "cancelled"
                                        )
                                    }
                                >
                                    <Text style={styles.buttonText}>
                                        Cancel
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        ) : null}

                        {order.status === "confirmed" ? (
                            <TouchableOpacity
                                style={styles.completeButton}
                                disabled={Boolean(busyOrderId)}
                                onPress={() =>
                                    changeStatus(
                                        order,
                                        "completed"
                                    )
                                }
                            >
                                <Text style={styles.buttonText}>
                                    Mark Completed
                                </Text>
                            </TouchableOpacity>
                        ) : null}
                    </View>
                ))
            )}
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
    centerState: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "transparent",
    },
    card: {
        backgroundColor: "#fcfffb",
        padding: 20,
        borderRadius: 15,
        marginBottom: 15,
    },
    orderTitle: {
        color: "#14532d",
        fontSize: 18,
        fontWeight: "bold",
    },
    detail: {
        color: "#555",
        marginTop: 8,
    },
    amount: {
        color: "#166534",
        fontSize: 20,
        fontWeight: "bold",
        marginTop: 10,
    },
    status: {
        color: "#d97706",
        fontWeight: "700",
        textTransform: "capitalize",
        marginTop: 10,
    },
    actions: {
        flexDirection: "row",
        gap: 10,
        marginTop: 15,
    },
    confirmButton: {
        flex: 1,
        backgroundColor: "#166534",
        borderRadius: 10,
        padding: 11,
        alignItems: "center",
    },
    cancelButton: {
        flex: 1,
        backgroundColor: "#dc2626",
        borderRadius: 10,
        padding: 11,
        alignItems: "center",
    },
    completeButton: {
        backgroundColor: "#166534",
        borderRadius: 10,
        padding: 12,
        alignItems: "center",
        marginTop: 15,
    },
    buttonText: {
        color: "#fff",
        fontWeight: "700",
    },
    emptyCard: {
        backgroundColor: "#fcfffb",
        borderRadius: 15,
        padding: 22,
    },
    emptyTitle: {
        color: "#166534",
        fontSize: 18,
        fontWeight: "bold",
    },
    emptyText: {
        color: "#555",
        marginTop: 8,
    },
});