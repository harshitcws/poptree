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
import { formatTreeDiameter, formatTreePrice } from "../../utils/treeListingFormat";
import useBids, { useFarmerBidActions } from "../../hooks/useBids";

import {
    deleteTreeListing,
    subscribeToTreeListing,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";

const money = (value) =>
    `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function ListingDetailsScreen({
    navigation,
    route,
}) {
    const initialListing = route?.params?.listing;
    const [listing, setListing] = useState(initialListing);
    const { bids, isLoading, errorMessage, refresh } = useBids("listing", initialListing?.id);
    const { busyBidId, updateBid } = useFarmerBidActions(navigation, refresh);

    useEffect(() => {
        if (!initialListing?.id) {
            return undefined;
        }

        const unsubscribeListing = subscribeToTreeListing(
            initialListing.id,
            (nextListing) => {
                if (!nextListing) {
                    navigation.navigate("MyListings");
                    return;
                }
                setListing(nextListing);
            },
            (error) =>
                Alert.alert(
                    "Could not load listing",
                    getFirebaseErrorMessage(error)
                )
        );
        return () => {
            unsubscribeListing();
        };
    }, [initialListing?.id, navigation]);

    if (!listing) {
        return (
            <View style={styles.emptyState}>
                <Text style={styles.emptyText}>
                    Listing not found.
                </Text>
            </View>
        );
    }

    const editListing = () => {
        navigation.navigate("AddTreeListing", {
            mode: "edit",
            listing,
        });
    };

    const removeListing = async () => {
        try {
            await deleteTreeListing(listing);
            navigation.navigate("MyListings");
        } catch (error) {
            Alert.alert(
                "Could not delete listing",
                getFirebaseErrorMessage(error)
            );
        }
    };

    const deleteListing = () => {
        Alert.alert(
            "Delete listing",
            `Remove ${listing.treeType} listing from My Listings?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: removeListing,
                },
            ]
        );
    };


    return (
        <ScrollView style={styles.container}>
            <ListingMedia
                item={listing}
                style={styles.image}
                nativeControls
                placeholder="No tree photo or video"
            />

            <View style={styles.content}>
                <Text style={styles.info}>
                    Trees: {listing.trees}
                </Text>
                <Text style={styles.info}>
                    Age: {listing.ageYears} Years
                </Text>
                {listing.minDiameter == null && listing.heightFeet > 0 ? (
                    <Text style={styles.info}>Height: {listing.heightFeet} Feet</Text>
                ) : null}
                <Text style={styles.info}>
                    Diameter: {formatTreeDiameter(listing)}
                </Text>
                <Text style={styles.info}>
                    {listing.expectedAmount != null ? "Expected Amount: " : "Rate: "}{formatTreePrice(listing)}
                </Text>
                <LocationWithMap
                    location={listing.location}
                    latitude={listing.latitude}
                    longitude={listing.longitude}
                    prefix="Location: "
                    textStyle={styles.info}
                    rowStyle={styles.locationRow}
                />

                <Text style={styles.descriptionTitle}>
                    Description
                </Text>
                <Text style={styles.description}>
                    {listing.description || "No description added."}
                </Text>
            </View>

            <Text style={styles.bidHeading}>Received Bids</Text>

            {isLoading ? (
                <View style={styles.emptyBidCard}><ActivityIndicator color="#14532d" /></View>
            ) : errorMessage ? (
                <View style={styles.emptyBidCard}>
                    <Text style={styles.emptyText}>{errorMessage}</Text>
                    <TouchableOpacity onPress={refresh} style={styles.bidActions}>
                        <Text style={styles.bidder}>Retry</Text>
                    </TouchableOpacity>
                </View>
            ) : bids.length === 0 ? (
                <View style={styles.emptyBidCard}>
                    <Text style={styles.emptyText}>
                        No bids received yet.
                    </Text>
                </View>
            ) : (
                bids.map((bid) => (
                    <View style={styles.bidCard} key={bid.id}>
                        <Text style={styles.bidder}>
                            {bid.contractorName}
                        </Text>
                        <Text style={styles.bidAmount}>
                            {money(bid.amount)}
                        </Text>
                        <Text
                            style={[
                                styles.bidStatus,
                                bid.status === "accepted" &&
                                    styles.accepted,
                                bid.status === "rejected" &&
                                    styles.rejected,
                            ]}
                        >
                            {bid.status}
                        </Text>

                        {bid.status === "pending" &&
                        listing.status === "active" ? (
                            <View style={styles.bidActions}>
                                <TouchableOpacity
                                    style={styles.acceptButton}
                                    disabled={Boolean(busyBidId)}
                                    onPress={() =>
                                        updateBid(bid, "accepted")
                                    }
                                >
                                    <Text style={styles.buttonText}>
                                        Accept
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.rejectButton}
                                    disabled={Boolean(busyBidId)}
                                    onPress={() =>
                                        updateBid(bid, "rejected")
                                    }
                                >
                                    <Text style={styles.buttonText}>
                                        Reject
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        ) : null}
                        {busyBidId === bid.id ? <ActivityIndicator color="#14532d" /> : null}
                    </View>
                ))
            )}

            {listing.status === "active" ? (
                <View style={styles.buttonRow}>
                    <TouchableOpacity
                        style={styles.editButton}
                        activeOpacity={0.82}
                        onPress={editListing}
                    >
                        <Text style={styles.buttonText}>
                            Edit Listing
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.deleteButton}
                        activeOpacity={0.82}
                        onPress={deleteListing}
                    >
                        <Text style={styles.buttonText}>
                            Delete
                        </Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <View style={styles.soldCard}>
                    <Text style={styles.soldText}>
                        This listing is {listing.status}.
                    </Text>
                </View>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "transparent",
    },
    image: {
        width: "100%",
        height: 250,
    },
    imagePlaceholder: {
        height: 180,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#dcfce7",
    },
    imagePlaceholderText: {
        color: "#166534",
        fontWeight: "700",
    },
    content: {
        padding: 20,
    },
    info: {
        fontSize: 16,
        marginBottom: 10,
        color: "#444",
    },
    locationRow: { alignItems: "center", marginBottom: 10 },
    descriptionTitle: {
        marginTop: 20,
        fontSize: 18,
        fontWeight: "bold",
    },
    description: {
        marginTop: 10,
        color: "#666",
        lineHeight: 22,
    },
    bidHeading: {
        fontSize: 22,
        fontWeight: "bold",
        paddingHorizontal: 20,
        marginTop: 10,
        marginBottom: 15,
    },
    bidCard: {
        backgroundColor: "#fcfffb",
        marginHorizontal: 20,
        borderRadius: 15,
        padding: 18,
        marginBottom: 12,
    },
    emptyBidCard: {
        backgroundColor: "#fcfffb",
        marginHorizontal: 20,
        borderRadius: 15,
        padding: 18,
    },
    bidder: {
        fontWeight: "bold",
        fontSize: 16,
    },
    bidAmount: {
        marginTop: 8,
        color: "#14532d",
        fontWeight: "bold",
        fontSize: 20,
    },
    bidStatus: {
        marginTop: 8,
        color: "#d97706",
        fontWeight: "700",
        textTransform: "capitalize",
    },
    accepted: {
        color: "#15803d",
    },
    rejected: {
        color: "#dc2626",
    },
    bidActions: {
        flexDirection: "row",
        gap: 10,
        marginTop: 14,
    },
    acceptButton: {
        flex: 1,
        backgroundColor: "#15803d",
        padding: 11,
        alignItems: "center",
        borderRadius: 10,
    },
    rejectButton: {
        flex: 1,
        backgroundColor: "#dc2626",
        padding: 11,
        alignItems: "center",
        borderRadius: 10,
    },
    buttonRow: {
        flexDirection: "row",
        gap: 12,
        margin: 20,
        marginBottom: 50,
    },
    editButton: {
        flex: 1,
        backgroundColor: "#14532d",
        padding: 15,
        borderRadius: 12,
        alignItems: "center",
    },
    deleteButton: {
        flex: 1,
        backgroundColor: "#dc2626",
        padding: 15,
        borderRadius: 12,
        alignItems: "center",
    },
    buttonText: {
        color: "#fff",
        fontWeight: "bold",
    },
    soldCard: {
        margin: 20,
        padding: 16,
        borderRadius: 12,
        backgroundColor: "#dcfce7",
    },
    soldText: {
        color: "#14532d",
        fontWeight: "700",
        textTransform: "capitalize",
        textAlign: "center",
    },
    emptyState: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "transparent",
    },
    emptyText: {
        color: "#555",
        lineHeight: 21,
    },
});
