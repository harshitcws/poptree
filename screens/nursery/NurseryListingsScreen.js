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

import ListingMedia from "../../components/ListingMedia";
import LocationWithMap from "../../components/LocationWithMap";

import {
    deleteNurseryListing,
    subscribeToNurseryListings,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";

const money = (value) =>
    `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function NurseryListingsScreen() {
    const [listings, setListings] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        return subscribeToNurseryListings(
            (items) => {
                setListings(items);
                setIsLoading(false);
            },
            (error) => {
                setIsLoading(false);
                Alert.alert(
                    "Could not load listings",
                    getFirebaseErrorMessage(error)
                );
            },
            true
        );
    }, []);

    const removeListing = async (listing) => {
        try {
            await deleteNurseryListing(listing);
        } catch (error) {
            Alert.alert(
                "Could not delete listing",
                getFirebaseErrorMessage(error)
            );
        }
    };

    const confirmDelete = (listing) => {
        Alert.alert(
            "Delete nursery listing",
            `Remove ${listing.variety} from your listings?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: () => removeListing(listing),
                },
            ]
        );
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
            {listings.length === 0 ? (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>
                        No nursery listings
                    </Text>
                    <Text style={styles.emptyText}>
                        Published plant listings will appear here.
                    </Text>
                </View>
            ) : (
                listings.map((listing) => (
                    <View style={styles.card} key={listing.id}>
                        {listing.mediaUrl ||
                        listing.imageUrl ? (
                            <ListingMedia
                                item={listing}
                                nativeControls
                                style={styles.image}
                            />
                        ) : null}
                        <Text style={styles.plantType}>
                            {listing.plantType}
                        </Text>
                        <Text style={styles.variety}>
                            {listing.variety}
                        </Text>
                        <Text style={styles.detail}>
                            {Number(
                                listing.quantity || 0
                            ).toLocaleString("en-IN")}{" "}
                            plants available
                        </Text>
                        <Text style={styles.price}>
                            {money(listing.price)} / plant
                        </Text>
                        <Text style={styles.detail}>
                            Booking: {listing.bookingStartDate} -{" "}
                            {listing.bookingEndDate}
                        </Text>
                        <LocationWithMap
                            location={listing.location}
                            latitude={listing.latitude}
                            longitude={listing.longitude}
                            textStyle={styles.detail}
                            rowStyle={styles.locationRow}
                        />
                        <TouchableOpacity
                            style={styles.deleteButton}
                            onPress={() =>
                                confirmDelete(listing)
                            }
                        >
                            <Text style={styles.deleteText}>
                                Delete Listing
                            </Text>
                        </TouchableOpacity>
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
        padding: 18,
        borderRadius: 15,
        marginBottom: 15,
    },
    image: {
        width: "100%",
        height: 170,
        borderRadius: 12,
        marginBottom: 14,
    },
    plantType: {
        fontSize: 20,
        fontWeight: "bold",
        color: "#14532d",
    },
    variety: {
        fontSize: 16,
        fontWeight: "700",
        marginTop: 5,
    },
    detail: {
        color: "#555",
        marginTop: 8,
        lineHeight: 20,
    },
    locationRow: { marginTop: 8 },
    price: {
        color: "#166534",
        fontSize: 19,
        fontWeight: "bold",
        marginTop: 10,
    },
    deleteButton: {
        borderColor: "#fecaca",
        borderWidth: 1,
        backgroundColor: "#fef2f2",
        borderRadius: 10,
        padding: 11,
        alignItems: "center",
        marginTop: 16,
    },
    deleteText: {
        color: "#dc2626",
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
