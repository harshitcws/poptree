import React, { useState } from "react";

import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
} from "react-native";

import {
    createTransporterTrip,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";

export default function AddTripScreen({
    navigation,
}) {
    const [fromLocation, setFromLocation] = useState("");
    const [destination, setDestination] = useState("");
    const [loadType, setLoadType] = useState("");
    const [vehicleNumber, setVehicleNumber] = useState("");
    const [freightAmount, setFreightAmount] = useState("");
    const [fuelCost, setFuelCost] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    const createTrip = async () => {
        if (isSaving) {
            return;
        }

        setIsSaving(true);

        try {
            await createTransporterTrip({
                fromLocation,
                destination,
                loadType,
                vehicleNumber,
                freightAmount,
                fuelCost,
            });
            Alert.alert(
                "Trip created",
                "The trip is now available in Active Trips.",
                [
                    {
                        text: "View Trips",
                        onPress: () =>
                            navigation.navigate(
                                "TransporterTrips"
                            ),
                    },
                ]
            );
        } catch (error) {
            Alert.alert(
                "Could not create trip",
                getFirebaseErrorMessage(error)
            );
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
        >
            <Text style={styles.label}>Pickup Location</Text>
            <TextInput
                style={styles.input}
                placeholder="From location"
                value={fromLocation}
                onChangeText={setFromLocation}
            />

            <Text style={styles.label}>Destination</Text>
            <TextInput
                style={styles.input}
                placeholder="Destination"
                value={destination}
                onChangeText={setDestination}
            />

            <Text style={styles.label}>Load Type</Text>
            <TextInput
                style={styles.input}
                placeholder="Timber load"
                value={loadType}
                onChangeText={setLoadType}
            />

            <Text style={styles.label}>Vehicle Number</Text>
            <TextInput
                style={styles.input}
                placeholder="UP 25 AB 1234"
                autoCapitalize="characters"
                value={vehicleNumber}
                onChangeText={setVehicleNumber}
            />

            <Text style={styles.label}>
                Freight Amount (Rs)
            </Text>
            <TextInput
                style={styles.input}
                placeholder="25000"
                keyboardType="decimal-pad"
                value={freightAmount}
                onChangeText={setFreightAmount}
            />

            <Text style={styles.label}>Fuel Cost (Rs)</Text>
            <TextInput
                style={styles.input}
                placeholder="5000"
                keyboardType="decimal-pad"
                value={fuelCost}
                onChangeText={setFuelCost}
            />

            <TouchableOpacity
                style={[
                    styles.button,
                    isSaving && styles.disabledButton,
                ]}
                disabled={isSaving}
                onPress={createTrip}
            >
                {isSaving ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.buttonText}>
                        Create Trip
                    </Text>
                )}
            </TouchableOpacity>
        </ScrollView>
        </KeyboardAvoidingView>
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
    label: {
        color: "#111",
        fontWeight: "700",
        marginTop: 12,
        marginBottom: 8,
    },
    input: {
        backgroundColor: "#fcfffb",
        padding: 15,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: "#d7e6d6",
    },
    button: {
        minHeight: 56,
        backgroundColor: "#0f766e",
        padding: 18,
        borderRadius: 15,
        marginTop: 25,
        alignItems: "center",
        justifyContent: "center",
    },
    disabledButton: {
        opacity: 0.65,
    },
    buttonText: {
        color: "#fff",
        fontWeight: "bold",
    },
});
