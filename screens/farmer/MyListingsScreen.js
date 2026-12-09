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
                            <Text style={styles.treeType}>
                                {item.treeType}
                            </Text>
                            <Text style={styles.detail}>
                                Trees: {item.trees}
                            </Text>
                            <Text style={styles.detail}>
                                {item.expectedAmount != null ? "Expected Amount: " : "Rate: "}{formatTreePrice(item)}
                            </Text>
                            <Text
                                style={[
                                    styles.status,
                                    item.status === "active" &&
                                        styles.active,
                                    item.status === "pending" &&
                                        styles.pending,
                                    item.status === "sold" &&
                                        styles.sold,
                                ]}
                            >
                                {status}
                            </Text>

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
                                    <Text style={styles.buttonText}>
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
        backgroundColor: "#f5f5f5",
    },
    content: {
        padding: 20,
        paddingBottom: 50,
    },
    centerState: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#f5f5f5",
        padding: 24,
    },
    stateText: {
        marginTop: 12,
        color: "#555",
    },
    card: {
        backgroundColor: "#fff",
        borderRadius: 16,
        padding: 20,
        marginBottom: 15,
        elevation: 2,
    },
    treeType: {
        fontSize: 22,
        fontWeight: "bold",
        color: "#111",
    },
    detail: {
        marginTop: 8,
        color: "#555",
        fontSize: 15,
    },
    status: {
        marginTop: 10,
        fontWeight: "bold",
        fontSize: 15,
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
        backgroundColor: "#dc2626",
        paddingVertical: 11,
        borderRadius: 10,
        alignItems: "center",
    },
    buttonText: {
        color: "#fff",
        fontWeight: "bold",
    },
    emptyCard: {
        backgroundColor: "#fff",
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
