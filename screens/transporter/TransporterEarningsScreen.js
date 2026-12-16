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
    subscribeToTransporterTrips,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";

const money = (value) =>
    `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function TransporterEarningsScreen() {
    const [trips, setTrips] = useState([]);

    useEffect(() => {
        return subscribeToTransporterTrips(
            setTrips,
            (error) =>
                Alert.alert(
                    "Could not load earnings",
                    getFirebaseErrorMessage(error)
                )
        );
    }, []);

    const completed = trips.filter(
        (trip) => trip.status === "delivered"
    );
    const gross = completed.reduce(
        (sum, trip) =>
            sum + Number(trip.freightAmount || 0),
        0
    );
    const fuel = completed.reduce(
        (sum, trip) => sum + Number(trip.fuelCost || 0),
        0
    );
    const net = gross - fuel;

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
        >
            <BotanicalSurface style={styles.totalCard}>
                <Text style={styles.totalLabel}>
                    Net Earnings
                </Text>
                <Text style={styles.total}>
                    {money(net)}
                </Text>
            </BotanicalSurface>
            <View style={styles.card}>
                <Text>Completed Trips</Text>
                <Text style={styles.value}>
                    {completed.length}
                </Text>
            </View>
            <View style={styles.card}>
                <Text>Gross Freight</Text>
                <Text style={styles.value}>
                    {money(gross)}
                </Text>
            </View>
            <View style={styles.card}>
                <Text>Fuel Cost</Text>
                <Text style={styles.value}>
                    {money(fuel)}
                </Text>
            </View>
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
        backgroundColor: "#0f766e",
        padding: 25,
        borderRadius: 20,
    },
    totalLabel: {
        color: "#ccfbf1",
        fontWeight: "700",
    },
    total: {
        fontSize: 34,
        color: "#fff",
        fontWeight: "bold",
        marginTop: 8,
    },
    card: {
        backgroundColor: "#fcfffb",
        padding: 20,
        borderRadius: 15,
        marginTop: 15,
    },
    value: {
        color: "#0f766e",
        fontWeight: "bold",
        fontSize: 22,
        marginTop: 8,
    },
});