import BotanicalSurface from "../../components/BotanicalSurface";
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
    deleteTreeListing,
    subscribeToMyTreeListings,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";

import { Ionicons } from "@expo/vector-icons";
import { formatTreePrice } from "../../utils/treeListingFormat";

export default function MyListingsScreen({
    navigation,
}) {
    const [listings, setListings] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        const unsubscribe = subscribeToMyTreeListings(
            (items) => {
                setListings(items);
                setErrorMessage("");
                setIsLoading(false);
            },
            (error) => {
                setErrorMessage(
                    getFirebaseErrorMessage(error)
                );
                setIsLoading(false);
            }
        );

        return unsubscribe;
    }, []);

    const openListing = (item) => {
        navigation.navigate("ListingDetails", {
            listing: item,
        });
    };

    const editListing = (event, item) => {
        event?.stopPropagation?.();
        navigation.navigate("AddTreeListing", {
            mode: "edit",
            listing: item,
        });
    };

    const removeListing = async (item) => {
        try {
            await deleteTreeListing(item);
        } catch (error) {
            Alert.alert(
                "Could not delete listing",
                getFirebaseErrorMessage(error)
            );
        }
    };

    const confirmDelete = (event, item) => {
        event?.stopPropagation?.();

        Alert.alert(
            "Delete listing",
            `Remove ${item.treeType} listing from My Listings?`,
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: () => removeListing(item),
                },
            ]
        );
    };

    if (isLoading) {
        return (
            <View style={styles.centerState}>
                <ActivityIndicator
                    size="large"
                    color="#14532d"
                />
                <Text style={styles.stateText}>
                    Loading your listings...
                </Text>
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
        >
            <BotanicalSurface style={styles.listIntro}>
                <Text style={styles.introEyebrow}>YOUR INVENTORY</Text>
                <Text style={styles.introTitle}>Tree listings</Text>
                <Text style={styles.introText}>{listings.length} listings in your account</Text>
            </BotanicalSurface>
            {errorMessage ? (
                <View style={styles.errorCard}>
                    <Text style={styles.errorText}>
                        {errorMessage}
                    </Text>
                </View>
            ) : null}

            {!errorMessage && listings.length === 0 ? (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>
                        No listings available
                    </Text>
                    <Text style={styles.emptyText}>
                        Add a tree listing to start receiving bids.
                    </Text>
                </View>
            ) : (
                listings.map((item) => {
                    const status =
                        item.status?.charAt(0).toUpperCase() +
                        item.status?.slice(1);

                    return (
                        <TouchableOpacity
                            key={item.id}
                            style={styles.card}
                            activeOpacity={0.86}
                            onPress={() => openListing(item)}
                        >
                            <View style={styles.cardHeader}>
                                <View style={styles.treeIcon}><Ionicons name="leaf-outline" size={22} color="#205c40" /></View>
                                <View style={styles.titleWrap}>
                                    <Text style={styles.treeType}>{item.treeType || "Tree listing"}</Text>
                                    <Text style={styles.detail}>Tree listing</Text>
                                </View>
                                <View style={[styles.statusPill, item.status === "pending" && styles.pendingPill]}>
                                    <Text style={[styles.status, item.status === "pending" && styles.pending]}>{status || "Unknown"}</Text>
                                </View>
                            </View>
                            <View style={styles.pricePanel}>
                                <View style={styles.titleWrap}>
                                    <Text style={styles.detail}>Trees</Text>
                                    <Text style={styles.metric}>{item.trees}</Text>
                                </View>
                                <View style={styles.titleWrap}>
                                    <Text style={styles.detail}>{item.expectedAmount != null ? "Expected amount" : "Rate"}</Text>
                                    <Text style={styles.metric}>{formatTreePrice(item)}</Text>
                                </View>
                            </View>

                            <View style={styles.buttonRow}>
                                <TouchableOpacity
                                    style={styles.editButton}
                                    activeOpacity={0.8}
                                    onPress={(event) =>
                                        editListing(event, item)
                                    }
                                >
                                    <Text style={styles.buttonText}>
                                        Edit
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.deleteButton}
                                    activeOpacity={0.8}
                                    onPress={(event) =>
                                        confirmDelete(event, item)
                                    }
                                >
                                    <Text style={[styles.buttonText, { color: "#a53024" }]}>
                                        Delete
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </TouchableOpacity>
                    );
                })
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
        padding: 24,
    },
    stateText: {
        marginTop: 12,
        color: "#555",
    },
    listIntro: { backgroundColor: "#164c36", borderRadius: 22, padding: 18, marginBottom: 18 },
    introEyebrow: { color: "#bee3c6", fontSize: 11, letterSpacing: 1.3, fontWeight: "700" },
    introTitle: { color: "#fff", fontSize: 25, fontWeight: "800", marginTop: 4 },
    introText: { color: "#d3e9d8", fontSize: 14, marginTop: 4 },
    card: {
        backgroundColor: "#ffffff", borderRadius: 20, padding: 16, marginBottom: 14,
        borderWidth: 1, borderColor: "#d8e5d5",
    },
    cardHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
    treeIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#e5f1e4", alignItems: "center", justifyContent: "center" },
    titleWrap: { flex: 1 },
    statusPill: { backgroundColor: "#e5f1e4", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
    pendingPill: { backgroundColor: "#fef3c7" },
    pricePanel: { flexDirection: "row", gap: 12, backgroundColor: "#f2f6ef", borderRadius: 14, padding: 12, marginTop: 14 },
    metric: { color: "#205c40", fontSize: 17, fontWeight: "800", marginTop: 3 },
    treeType: {
        fontSize: 18,
        fontWeight: "800",
        color: "#183126",
    },
    detail: {
        marginTop: 2,
        color: "#526458",
        fontSize: 13,
    },
    status: {
        fontWeight: "700",
        color: "#205c40",
        fontSize: 12,
    },
    active: {
        color: "#15803d",
    },
    pending: {
        color: "#d97706",
    },
    sold: {
        color: "#14532d",
    },
    buttonRow: {
        flexDirection: "row",
        gap: 12,
        marginTop: 15,
    },
    editButton: {
        flex: 1,
        backgroundColor: "#14532d",
        paddingVertical: 11,
        borderRadius: 10,
        alignItems: "center",
    },
    deleteButton: {
        flex: 1,
        backgroundColor: "#fff2ef",
        borderWidth: 1,
        borderColor: "#efc9c2",
        paddingVertical: 11,
        borderRadius: 10,
        alignItems: "center",
    },
    buttonText: {
        color: "#fff",
        fontWeight: "bold",
    },
    emptyCard: {
        backgroundColor: "#fcfffb",
        borderRadius: 16,
        padding: 22,
        elevation: 1,
    },
    emptyTitle: {
        color: "#14532d",
        fontSize: 18,
        fontWeight: "bold",
        marginBottom: 8,
    },
    emptyText: {
        color: "#555",
        lineHeight: 22,
    },
    errorCard: {
        backgroundColor: "#fef2f2",
        borderColor: "#fecaca",
        borderWidth: 1,
        borderRadius: 14,
        padding: 16,
        marginBottom: 16,
    },
    errorText: {
        color: "#991b1b",
        lineHeight: 21,
    },
});
