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
import LocationWithMap from "../../components/LocationWithMap";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";

const money = (value) =>
    `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function TransporterFuelReportsScreen() {
    const [trips, setTrips] = useState([]);

    useEffect(() => {
        return subscribeToTransporterTrips(
            setTrips,
            (error) =>
                Alert.alert(
                    "Could not load fuel reports",
                    getFirebaseErrorMessage(error)
                )
        );
    }, []);

    const totalFuel = trips.reduce(
        (sum, trip) => sum + Number(trip.fuelCost || 0),
        0
    );
    const averageFuel =
        trips.length > 0 ? totalFuel / trips.length : 0;

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
        >
            <View style={styles.card}>
                <Text>Total Fuel Cost</Text>
                <Text style={styles.amount}>
                    {money(totalFuel)}
                </Text>
            </View>
            <View style={styles.card}>
                <Text>Average Per Trip</Text>
                <Text style={styles.amount}>
                    {money(averageFuel)}
                </Text>
            </View>

            {trips.map((trip) => (
                <View style={styles.tripCard} key={trip.id}>
                    <Text style={styles.tripTitle}>
                        {trip.vehicleNumber}
                    </Text>
                    <View style={styles.locations}>
                        <LocationWithMap location={trip.fromLocation} prefix="From: " textStyle={styles.tripDetail} rowStyle={styles.locationRow} />
                        <LocationWithMap location={trip.destination} prefix="To: " textStyle={styles.tripDetail} rowStyle={styles.locationRow} />
                    </View>
                    <Text style={styles.tripFuel}>
                        Fuel: {money(trip.fuelCost)}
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
    card: {
        backgroundColor: "#fcfffb",
        padding: 20,
        borderRadius: 15,
        marginBottom: 15,
    },
    amount: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#0f766e",
        marginTop: 8,
    },
    tripCard: {
        backgroundColor: "#ecfeff",
        padding: 17,
        borderRadius: 14,
        marginBottom: 12,
    },
    tripTitle: {
        color: "#0f766e",
        fontWeight: "bold",
    },
    tripDetail: {
        color: "#555",
        marginTop: 7,
    },
    locations: { gap: 4 },
    locationRow: { alignItems: "center" },
    tripFuel: {
        color: "#0f766e",
        fontWeight: "700",
        marginTop: 8,
    },
});
