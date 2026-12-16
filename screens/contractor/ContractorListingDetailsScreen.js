import React, {
    useEffect,
    useState,
} from "react";

import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import ListingMedia from "../../components/ListingMedia";
import { formatTreeDiameter, formatTreePrice } from "../../utils/treeListingFormat";
import ContractorLocation from "../../components/ContractorLocation";

import {
    subscribeToTreeListing,
} from "../../utils/firestoreData";

export default function ContractorListingDetailsScreen({
    navigation,
    route,
}) {
    const initialListing = route?.params?.listing;
    const [listing, setListing] = useState(initialListing);

    useEffect(() => {
        if (!initialListing?.id) {
            return undefined;
        }

        return subscribeToTreeListing(
            initialListing.id,
            setListing
        );
    }, [initialListing?.id]);

    if (!listing) {
        return (
            <View style={styles.emptyState}>
                <Text style={styles.emptyText}>
                    This listing is no longer available.
                </Text>
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
        >
            <ListingMedia
                item={listing}
                style={styles.image}
                nativeControls
                placeholder="No tree photo or video"
            />

            <View style={styles.card}>
                <Text style={styles.detail}>
                    Trees: {listing.trees}
                </Text>
                <Text style={styles.detail}>
                    Age: {listing.ageYears} Years
                </Text>
                {listing.minDiameter == null && listing.heightFeet > 0 ? (
                    <Text style={styles.detail}>Height: {listing.heightFeet} Feet</Text>
                ) : null}
                <Text style={styles.detail}>
                    Diameter: {formatTreeDiameter(listing)}
                </Text>
                <ContractorLocation location={listing.location} latitude={listing.latitude} longitude={listing.longitude} />
                <Text style={styles.rate}>
                    {formatTreePrice(listing)}
                </Text>
                <Text style={styles.description}>
                    {listing.description ||
                        "No description provided."}
                </Text>
            </View>

            {listing.status === "active" ? (
                <TouchableOpacity
                    style={styles.bidButton}
                    activeOpacity={0.84}
                    onPress={() =>
                        navigation.navigate("PlaceBid", {
                            listing,
                        })
                    }
                >
                    <Text style={styles.bidText}>Place Bid</Text>
                </TouchableOpacity>
            ) : (
                <View style={styles.closedCard}>
                    <Text style={styles.closedText}>
                        This listing is no longer accepting bids.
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
    content: {
        padding: 20,
        paddingBottom: 50,
    },
    image: {
        width: "100%",
        height: 220,
        borderRadius: 16,
        marginBottom: 16,
    },
    card: {
        padding: 20,
        borderRadius: 16,
        backgroundColor: "#fcfffb",
    },
    detail: {
        fontSize: 16,
        marginBottom: 12,
        color: "#444",
    },
    rate: {
        fontSize: 21,
        fontWeight: "bold",
        color: "#145c32",
        marginTop: 4,
    },
    description: {
        color: "#666",
        lineHeight: 22,
        marginTop: 16,
    },
    bidButton: {
        backgroundColor: "#145c32",
        padding: 18,
        borderRadius: 15,
        alignItems: "center",
        marginTop: 20,
    },
    bidText: {
        color: "#fff",
        fontWeight: "bold",
        fontSize: 16,
    },
    closedCard: {
        padding: 16,
        borderRadius: 14,
        backgroundColor: "#ffedd5",
        marginTop: 20,
    },
    closedText: {
        color: "#9a3412",
        textAlign: "center",
        fontWeight: "700",
    },
    emptyState: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "transparent",
        padding: 24,
    },
    emptyText: {
        color: "#555",
        textAlign: "center",
    },
});
