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
    View,
} from "react-native";

import {
    subscribeToMyDeals,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";
import ContractorLocation from "../../components/ContractorLocation";

const money = (value) =>
    `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function ContractorDealsScreen() {
    const [deals, setDeals] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        return subscribeToMyDeals(
            (items) => {
                setDeals(items);
                setIsLoading(false);
            },
            (error) => {
                setIsLoading(false);
                Alert.alert(
                    "Could not load deals",
                    getFirebaseErrorMessage(error)
                );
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
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
        >
            {deals.length === 0 ? (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>
                        No won deals
                    </Text>
                    <Text style={styles.emptyText}>
                        Accepted bids will be saved here.
                    </Text>
                </View>
            ) : (
                deals.map((deal) => (
                    <View style={styles.card} key={deal.id}>
                        <Text style={styles.tree}>
                            {deal.treeType}
                        </Text>
                        <Text style={styles.price}>
                            {money(deal.amount)}
                        </Text>
                        <ContractorLocation location={deal.location} latitude={deal.latitude} longitude={deal.longitude} />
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
        borderRadius: 18,
        padding: 20,
        marginBottom: 15,
    },
    tree: {
        fontSize: 20,
        fontWeight: "bold",
    },
    price: {
        fontSize: 24,
        marginTop: 10,
        fontWeight: "bold",
        color: "#145c32",
    },
    emptyCard: {
        padding: 22,
        borderRadius: 16,
        backgroundColor: "#fcfffb",
    },
    emptyTitle: {
        color: "#145c32",
        fontWeight: "bold",
        fontSize: 18,
    },
    emptyText: {
        color: "#555",
        marginTop: 8,
    },
});
