import React, { useRef, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
} from "react-native";

import ListingMedia from "../../components/ListingMedia";
import LocationWithMap from "../../components/LocationWithMap";
import PlantFlowProgress from "../../components/PlantFlowProgress";
import usePlantDraft from "../../hooks/usePlantDraft";
import {
    createNurseryListing,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";

export default function PlantReviewScreen({
    navigation,
    route,
}) {
    const { draft: plantDraft, clear } = usePlantDraft(route);
    const [isPublishing, setIsPublishing] =
        useState(false);
    const publishing = useRef(false);
    const mediaUri =
        plantDraft.mediaUri || plantDraft.imageUri;

    const publishListing = async () => {
        if (publishing.current) {
            return;
        }

        publishing.current = true;
        setIsPublishing(true);

        try {
            await createNurseryListing(plantDraft);
            clear();

            navigation.reset({
                index: 1,
                routes: [{ name: "NurseryHome" }, { name: "PlantPublished" }],
            });
        } catch (error) {
            Alert.alert(
                "Could not publish listing",
                getFirebaseErrorMessage(error)
            );
        } finally {
            publishing.current = false;
            setIsPublishing(false);
        }
    };

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
        >
            <PlantFlowProgress current={4} />
            {mediaUri ? (
                <ListingMedia
                    uri={mediaUri}
                    mediaType={
                        plantDraft.mediaType || "image"
                    }
                    contentType={
                        plantDraft.mediaContentType ||
                        plantDraft.imageContentType
                    }
                    style={styles.media}
                    nativeControls
                />
            ) : null}

            <Text style={styles.item}>
                Plant: {plantDraft.plantType}
            </Text>
            <Text style={styles.item}>
                Variety: {plantDraft.variety}
            </Text>
            {plantDraft.age ? (
                <Text style={styles.item}>Age: {plantDraft.age}</Text>
            ) : null}
            <Text style={styles.item}>
                Quantity: {plantDraft.quantity}
            </Text>
            <Text style={styles.item}>
                Price: Rs {plantDraft.price} / plant
            </Text>
            <LocationWithMap location={plantDraft.location} prefix="Location: " textStyle={styles.item} rowStyle={styles.locationRow} />
            {plantDraft.bookingStartDate || plantDraft.bookingEndDate ? (
                <Text style={styles.item}>
                    Booking: {plantDraft.bookingStartDate || "Not set"} - {plantDraft.bookingEndDate || "Not set"}
                </Text>
            ) : null}
            <Text style={styles.item}>
                Delivery:{" "}
                {plantDraft.delivery
                    ? "Available"
                    : "Not available"}
            </Text>
            {plantDraft.description ? <Text style={styles.item}>Description: {plantDraft.description}</Text> : null}

            <TouchableOpacity
                style={[
                    styles.button,
                    isPublishing && styles.disabledButton,
                ]}
                disabled={isPublishing}
                onPress={publishListing}
            >
                {isPublishing ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.buttonText}>
                        Publish Listing
                    </Text>
                )}
            </TouchableOpacity>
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
    media: {
        width: "100%",
        height: 210,
        borderRadius: 16,
        marginBottom: 8,
        overflow: "hidden",
    },
    item: {
        backgroundColor: "#fcfffb",
        padding: 18,
        borderRadius: 12,
        marginTop: 12,
        color: "#334155",
        fontWeight: "600",
    },
    locationRow: { marginBottom: 8 },
    button: {
        minHeight: 56,
        backgroundColor: "#166534",
        padding: 18,
        borderRadius: 15,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 30,
    },
    disabledButton: {
        opacity: 0.65,
    },
    buttonText: {
        color: "#fff",
        fontWeight: "bold",
    },
});
