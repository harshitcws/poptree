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

export default function TransporterDeliveriesScreen() {
    const [trips, setTrips] = useState([]);

    useEffect(() => {
        return subscribeToTransporterTrips(
            setTrips,
            (error) =>
                Alert.alert(
                    "Could not load deliveries",
                    getFirebaseErrorMessage(error)
                )
        );
    }, []);

    const deliveries = trips.filter(
        (trip) => trip.status === "delivered"
    );

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
        >
            {deliveries.length === 0 ? (
                <View style={styles.card}>
                    <Text style={styles.title}>
                        No completed deliveries
                    </Text>
                    <Text style={styles.detail}>
                        Delivered trips will appear here.
                    </Text>
                </View>
            ) : null}

            {deliveries.map((trip) => (
                <View style={styles.card} key={trip.id}>
                    <View style={styles.locations}>
                        <LocationWithMap location={trip.fromLocation} prefix="From: " textStyle={styles.title} rowStyle={styles.locationRow} />
                        <LocationWithMap location={trip.destination} prefix="To: " textStyle={styles.title} rowStyle={styles.locationRow} />
                    </View>
                    <Text style={styles.detail}>
                        {trip.loadType} - {trip.vehicleNumber}
                    </Text>
                    <Text style={styles.status}>
                        Delivered Successfully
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
    title: {
        fontSize: 17,
        fontWeight: "bold",
    },
    locations: { gap: 4 },
    locationRow: { alignItems: "center" },
    detail: {
        color: "#555",
        marginTop: 8,
    },
    status: {
        color: "#0f766e",
        fontWeight: "700",
        marginTop: 10,
    },
});
