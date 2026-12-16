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
    subscribeToTransporterTrips,
    updateTransporterTripStatus,
} from "../../utils/firestoreData";
import LocationWithMap from "../../components/LocationWithMap";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";

const money = (value) =>
    `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function TransporterTripsScreen() {
    const [trips, setTrips] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [busyTripId, setBusyTripId] = useState("");

    useEffect(() => {
        return subscribeToTransporterTrips(
            (items) => {
                setTrips(items);
                setIsLoading(false);
            },
            (error) => {
                setIsLoading(false);
                Alert.alert(
                    "Could not load trips",
                    getFirebaseErrorMessage(error)
                );
            }
        );
    }, []);

    const markDelivered = async (trip) => {
        setBusyTripId(trip.id);

        try {
            await updateTransporterTripStatus(
                trip,
                "delivered"
            );
        } catch (error) {
            Alert.alert(
                "Could not update trip",
                getFirebaseErrorMessage(error)
            );
        } finally {
            setBusyTripId("");
        }
    };

    if (isLoading) {
        return (
            <View style={styles.centerState}>
                <ActivityIndicator
                    size="large"
                    color="#0f766e"
                />
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
        >
            {trips.length === 0 ? (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>
                        No trips created
                    </Text>
                    <Text style={styles.emptyText}>
                        New trips will appear here.
                    </Text>
                </View>
            ) : null}

            {trips.map((trip) => (
                <View style={styles.card} key={trip.id}>
                    <View style={styles.locations}>
                        <LocationWithMap location={trip.fromLocation} prefix="From: " textStyle={styles.trip} rowStyle={styles.locationRow} />
                        <LocationWithMap location={trip.destination} prefix="To: " textStyle={styles.trip} rowStyle={styles.locationRow} />
                    </View>
                    <Text style={styles.detail}>
                        {trip.loadType} - {trip.vehicleNumber}
                    </Text>
                    <Text style={styles.amount}>
                        Freight: {money(trip.freightAmount)}
                    </Text>
                    <Text style={styles.status}>
                        {trip.status}
                    </Text>

                    {trip.status === "active" ? (
                        <TouchableOpacity
                            style={styles.completeButton}
                            disabled={Boolean(busyTripId)}
                            onPress={() =>
                                markDelivered(trip)
                            }
                        >
                            <Text style={styles.buttonText}>
                                Mark Delivered
                            </Text>
                        </TouchableOpacity>
                    ) : null}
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
    trip: {
        fontSize: 18,
        fontWeight: "bold",
    },
    locations: { gap: 4 },
    locationRow: { alignItems: "center" },
    detail: {
        color: "#555",
        marginTop: 8,
    },
    amount: {
        color: "#0f766e",
        fontWeight: "700",
        marginTop: 10,
    },
    status: {
        marginTop: 10,
        color: "#0f766e",
        fontWeight: "bold",
        textTransform: "capitalize",
    },
    completeButton: {
        padding: 11,
        borderRadius: 10,
        alignItems: "center",
        backgroundColor: "#0f766e",
        marginTop: 14,
    },
    buttonText: {
        color: "#fff",
        fontWeight: "700",
    },
    emptyCard: {
        padding: 22,
        borderRadius: 15,
        backgroundColor: "#fcfffb",
    },
    emptyTitle: {
        color: "#0f766e",
        fontSize: 18,
        fontWeight: "bold",
    },
    emptyText: {
        color: "#555",
        marginTop: 8,
    },
});
