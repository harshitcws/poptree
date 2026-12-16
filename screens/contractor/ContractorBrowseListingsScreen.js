import React, {
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import {
    subscribeToActiveTreeListings,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";

import { formatTreePrice } from "../../utils/treeListingFormat";
import ContractorLocation from "../../components/ContractorLocation";

export default function ContractorBrowseListingsScreen({
    navigation,
}) {
    const [listings, setListings] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        return subscribeToActiveTreeListings(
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
    }, []);

    if (isLoading) {
        return (
            <View style={styles.centerState}>
                <ActivityIndicator
                    size="large"
                    color="#145c32"
                />
                <Text style={styles.stateText}>
                    Loading active listings...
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
                        No active tree listings
                    </Text>
                    <Text style={styles.emptyText}>
                        New farmer listings will appear here
                        automatically.
                    </Text>
                </View>
            ) : (
                listings.map((item) => (
                    <View
                        key={item.id}
                        style={styles.card}
                    >
                        <TouchableOpacity
                            activeOpacity={0.84}
                            onPress={() => navigation.navigate("ContractorListingDetails", { listing: item })}
                        >
                            <Text style={styles.treeType}>{item.treeType}</Text>
                            <Text style={styles.detail}>Trees: {item.trees}</Text>
                            {item.ageYears ? <Text style={styles.detail}>Age: {item.ageYears} years</Text> : null}
                            <Text style={styles.rate}>{formatTreePrice(item)}</Text>
                        </TouchableOpacity>
                        <ContractorLocation location={item.location} latitude={item.latitude} longitude={item.longitude} />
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
    stateText: {
        marginTop: 12,
        color: "#555",
    },
    card: {
        backgroundColor: "#fcfffb",
        borderRadius: 18,
        padding: 20,
        marginBottom: 15,
        elevation: 2,
    },
    treeType: {
        fontSize: 22,
        fontWeight: "bold",
    },
    detail: {
        marginTop: 8,
        color: "#555",
    },
    rate: {
        marginTop: 10,
        fontSize: 20,
        fontWeight: "bold",
        color: "#145c32",
    },
    emptyCard: {
        backgroundColor: "#fcfffb",
        borderRadius: 16,
        padding: 22,
    },
    emptyTitle: {
        color: "#145c32",
        fontSize: 18,
        fontWeight: "bold",
    },
    emptyText: {
        color: "#555",
        lineHeight: 22,
        marginTop: 8,
    },
    errorCard: {
        backgroundColor: "#fef2f2",
        borderColor: "#fecaca",
        borderWidth: 1,
        borderRadius: 14,
        padding: 16,
    },
    errorText: {
        color: "#991b1b",
    },
});
