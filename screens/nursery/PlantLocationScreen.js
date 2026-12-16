import React, { useState } from "react";

import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Linking,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
} from "react-native";
import * as Location from "expo-location";
import PlantFlowProgress from "../../components/PlantFlowProgress";
import usePlantDraft from "../../hooks/usePlantDraft";
import CalendarDateField, { parseCalendarDate } from "../../components/CalendarDateField";

export default function PlantLocationScreen({
    navigation,
    route,
}) {
    const { draft, update, flowKey } = usePlantDraft(route);
    const location = draft.location || "";
    const description = draft.description || "";
    const bookingStartDate = draft.bookingStartDate || "";
    const bookingEndDate = draft.bookingEndDate || "";
    const delivery = draft.delivery ?? true;
    const setLocation = (value) => update({ location: value });
    const setDescription = (value) => update({ description: value });
    const setBookingStartDate = (value) => {
        const start = parseCalendarDate(value);
        const end = parseCalendarDate(bookingEndDate);
        update({ bookingStartDate: value, ...(start && end && end < start ? { bookingEndDate: "" } : {}) });
    };
    const setBookingEndDate = (value) => update({ bookingEndDate: value });
    const [isDetectingLocation, setIsDetectingLocation] = useState(false);

    const detectLocation = async () => {
        if (isDetectingLocation) return;
        setIsDetectingLocation(true);
        try {
            const permission = await Location.requestForegroundPermissionsAsync();
            if (permission.status !== "granted") {
                Alert.alert(
                    "Location permission needed",
                    permission.canAskAgain
                        ? "Allow PopTree to access your location while using the app."
                        : "Enable location access for PopTree in your device settings.",
                    permission.canAskAgain
                        ? [{ text: "OK" }]
                        : [
                            { text: "Cancel", style: "cancel" },
                            { text: "Open Settings", onPress: () => Linking.openSettings() },
                        ]
                );
                return;
            }

            const servicesEnabled = await Location.hasServicesEnabledAsync();
            if (!servicesEnabled) {
                Alert.alert("Location is turned off", "Turn on device location services and try again.");
                return;
            }

            let position = await Location.getLastKnownPositionAsync();
            if (!position) {
                position = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced,
                });
            } else {
                const ageMs = Date.now() - position.timestamp;
                if (ageMs > 60_000) {
                    position = await Location.getCurrentPositionAsync({
                        accuracy: Location.Accuracy.Balanced,
                    });
                }
            }

            const { latitude, longitude } = position.coords;
            const places = await Location.reverseGeocodeAsync({ latitude, longitude });
            const place = places?.[0];
            const address = place
                ? [place.name, place.street, place.subregion, place.city, place.district, place.region, place.postalCode]
                    .filter((part, index, all) => part && all.indexOf(part) === index)
                    .join(", ")
                : "";
            setLocation(address || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        } catch (error) {
            Alert.alert(
                "Could not detect location",
                "Check GPS and internet, or enter the nursery address manually."
            );
        } finally {
            setIsDetectingLocation(false);
        }
    };

    const continueToPhotos = () => {
        if (
            !location.trim()
        ) {
            Alert.alert(
                "Complete booking details",
                "Enter the nursery location to continue."
            );
            return;
        }

        const plantDraft = update({
            location: location.trim(),
            description: description.trim(),
            bookingStartDate: bookingStartDate.trim(),
            bookingEndDate: bookingEndDate.trim(),
            delivery,
        });
        navigation.navigate("PlantPhotos", { flowKey, plantDraft });
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
        >
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
        >
            <PlantFlowProgress current={2} />
            <Text style={styles.label}>Nursery Location</Text>
            <TextInput
                style={styles.input}
                placeholder="Village, district, state"
                value={location}
                onChangeText={setLocation}
            />
            <TouchableOpacity
                style={styles.secondaryButton}
                onPress={detectLocation}
                disabled={isDetectingLocation}
                activeOpacity={0.84}
            >
                {isDetectingLocation ? (
                    <ActivityIndicator color="#166534" />
                ) : (
                    <Text style={styles.secondaryButtonText}>Auto-Detect Current Location</Text>
                )}
            </TouchableOpacity>

            <CalendarDateField
                label="Booking Start Date"
                value={bookingStartDate}
                onChange={setBookingStartDate}
            />

            <CalendarDateField
                label="Booking End Date"
                value={bookingEndDate}
                onChange={setBookingEndDate}
                minimumDate={bookingStartDate}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
                style={[styles.input, styles.description]}
                placeholder="Plant quality and booking details"
                multiline
                value={description}
                onChangeText={setDescription}
            />

            <TouchableOpacity
                style={[
                    styles.deliveryToggle,
                    delivery && styles.deliveryToggleActive,
                ]}
                onPress={() => update({ delivery: !delivery })}
            >
                <Text
                    style={[
                        styles.deliveryText,
                        delivery && styles.deliveryTextActive,
                    ]}
                >
                    Delivery {delivery ? "Available" : "Not Available"}
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.button}
                activeOpacity={0.84}
                onPress={continueToPhotos}
            >
                <Text style={styles.buttonText}>Next</Text>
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
        fontWeight: "700",
        marginBottom: 8,
        marginTop: 12,
    },
    input: {
        backgroundColor: "#fcfffb",
        padding: 15,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#ddd",
    },
    secondaryButton: {
        marginTop: 12,
        backgroundColor: "#fcfffb",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#bbf7d0",
        padding: 15,
        alignItems: "center",
    },
    secondaryButtonText: {
        color: "#166534",
        fontWeight: "700",
    },
    description: {
        minHeight: 120,
        textAlignVertical: "top",
    },
    deliveryToggle: {
        marginTop: 18,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#bbf7d0",
        padding: 15,
        alignItems: "center",
        backgroundColor: "#fcfffb",
    },
    deliveryToggleActive: {
        backgroundColor: "#dcfce7",
    },
    deliveryText: {
        color: "#555",
        fontWeight: "700",
    },
    deliveryTextActive: {
        color: "#166534",
    },
    button: {
        backgroundColor: "#166534",
        padding: 18,
        borderRadius: 15,
        marginTop: 30,
        alignItems: "center",
    },
    buttonText: {
        color: "#fff",
        fontWeight: "bold",
    },
});
