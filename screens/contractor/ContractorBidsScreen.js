import React from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import useBids from "../../hooks/useBids";

const money = (value) => `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function ContractorBidsScreen() {
    const { bids, isLoading, errorMessage, refresh } = useBids("sent");

    if (isLoading) {
        return (
            <View style={styles.centerState}>
                <ActivityIndicator
                    size="large"
                    color="#145c32"
                />
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
            refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} colors={["#145c32"]} />}
        >
            {errorMessage ? (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>Could not load bids</Text>
                    <Text style={styles.emptyText}>{errorMessage}</Text>
                    <TouchableOpacity onPress={refresh}>
                        <Text style={styles.emptyTitle}>Retry</Text>
                    </TouchableOpacity>
                </View>
            ) : bids.length === 0 ? (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>
                        No bids submitted
                    </Text>
                    <Text style={styles.emptyText}>
                        Bids placed on farmer listings will appear
                        here.
                    </Text>
                </View>
            ) : (
                bids.map((bid) => (
                    <View style={styles.card} key={bid.id}>
                        <Text style={styles.tree}>
                            {bid.listingTitle}
                        </Text>
                        <Text style={styles.amount}>
                            {money(bid.amount)}
                        </Text>
                        <Text
                            style={[
                                styles.status,
                                bid.status === "accepted" &&
                                    styles.accepted,
                                bid.status === "rejected" &&
                                    styles.rejected,
                            ]}
                        >
                            {bid.status}
                        </Text>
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
        borderRadius: 18,
        padding: 20,
        marginBottom: 15,
    },
    tree: {
        fontSize: 20,
        fontWeight: "bold",
    },
    amount: {
        marginTop: 10,
        fontSize: 24,
        color: "#145c32",
        fontWeight: "bold",
    },
    status: {
        marginTop: 10,
        color: "#d97706",
        fontWeight: "bold",
        textTransform: "capitalize",
    },
    accepted: {
        color: "#15803d",
    },
    rejected: {
        color: "#dc2626",
    },
    emptyCard: {
        padding: 22,
        borderRadius: 16,
        backgroundColor: "#fcfffb",
    },
    emptyTitle: {
        color: "#145c32",
        fontWeight: "bold",
        fontSize: 18,
    },
    emptyText: {
        color: "#555",
        marginTop: 8,
        lineHeight: 22,
    },
});
