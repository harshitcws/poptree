import React, { useState } from "react";

import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import {
    placeTreeBid,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";
import ContractorLocation from "../../components/ContractorLocation";

export default function PlaceBidScreen({
    navigation,
    route,
}) {
    const listing = route?.params?.listing;
    const [amount, setAmount] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    const submitBid = async () => {
        if (isSaving) {
            return;
        }

        setIsSaving(true);

        try {
            await placeTreeBid(listing, amount);
            navigation.reset({ index: 0, routes: [{ name: "ContractorHome" }] });
            Alert.alert("Bid submitted", "Your bid is now visible to the farmer.");
        } catch (error) {
            Alert.alert(
                "Could not submit bid",
                getFirebaseErrorMessage(error)
            );
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.summaryCard}>
                <Text style={styles.listingTitle}>
                    {listing?.treeType || "Tree listing"}
                </Text>
                <Text style={styles.summaryText}>
                    {listing?.trees || 0} trees
                </Text>
                <ContractorLocation location={listing?.location} latitude={listing?.latitude} longitude={listing?.longitude} />
            </View>

            <Text style={styles.label}>Bid Amount (Rs)</Text>
            <TextInput
                placeholder="Enter bid amount"
                style={styles.input}
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
            />

            <TouchableOpacity
                style={[
                    styles.button,
                    isSaving && styles.disabledButton,
                ]}
                disabled={isSaving}
                onPress={submitBid}
            >
                {isSaving ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.buttonText}>
                        Submit Bid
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
    content: { padding: 20, paddingBottom: 48, flexGrow: 1 },
    summaryCard: {
        backgroundColor: "#fcfffb",
        borderRadius: 16,
        padding: 18,
        marginBottom: 22,
    },
    listingTitle: {
        fontSize: 20,
        fontWeight: "bold",
        color: "#145c32",
    },
    summaryText: {
        color: "#555",
        marginTop: 7,
    },
    label: {
        color: "#111",
        fontWeight: "700",
        marginBottom: 9,
    },
    input: {
        backgroundColor: "#fcfffb",
        borderRadius: 14,
        padding: 15,
        borderWidth: 1,
        borderColor: "#ddd",
    },
    button: {
        minHeight: 56,
        backgroundColor: "#145c32",
        padding: 18,
        borderRadius: 14,
        marginTop: 20,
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
