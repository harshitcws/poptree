import React, { useEffect } from "react";
import PlantFlowProgress from "../../components/PlantFlowProgress";
import usePlantDraft from "../../hooks/usePlantDraft";

import {
    Alert,
    KeyboardAvoidingView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    Platform,
} from "react-native";

export default function AddPlantScreen({
    navigation,
    route,
}) {
    const { draft, update, clear, flowKey } = usePlantDraft(route);
    useEffect(() => () => clear(), [flowKey]);
    const plantType = draft.plantType || "";
    const variety = draft.variety || "";
    const age = draft.age || "";
    const quantity = String(draft.quantity || "");
    const price = String(draft.price || "");

    const continueToLocation = () => {
        if (
            !plantType.trim() ||
            !variety.trim() ||
            !quantity.trim() ||
            !price.trim()
        ) {
            Alert.alert(
                "Complete plant details",
                "Enter the plant type, variety, available quantity, and price."
            );
            return;
        }
        if (!/^\d+$/.test(quantity.trim()) || Number(quantity) <= 0 || !Number.isSafeInteger(Number(quantity)) || !Number.isFinite(Number(price)) || Number(price) <= 0) {
            Alert.alert("Check quantity and price", "Enter a whole quantity greater than zero and a price greater than zero.");
            return;
        }

        const plantDraft = update({
            plantType: plantType.trim(),
            variety: variety.trim(),
            age: age.trim(),
            quantity: quantity.trim(),
            price: price.trim(),
        });
        navigation.navigate("PlantLocation", { flowKey, plantDraft });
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
            keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "none"}
        >
            <PlantFlowProgress current={1} />

            <Text style={styles.label}>Plant Type</Text>
            <TextInput
                style={styles.input}
                placeholder="Poplar Plants"
                value={plantType}
                onChangeText={(value) => update({ plantType: value })}
            />

            <Text style={styles.label}>Variety</Text>
            <TextInput
                style={styles.input}
                placeholder="Poplar S-7"
                value={variety}
                onChangeText={(value) => update({ variety: value })}
            />

            <Text style={styles.label}>Plant Age</Text>
            <TextInput
                style={styles.input}
                placeholder="6-8 Months"
                value={age}
                onChangeText={(value) => update({ age: value })}
            />

            <Text style={styles.label}>
                Available Quantity
            </Text>
            <TextInput
                style={styles.input}
                placeholder="5000"
                keyboardType="number-pad"
                value={quantity}
                onChangeText={(value) => update({ quantity: value })}
            />

            <Text style={styles.label}>
                Price Per Plant (Rs)
            </Text>
            <TextInput
                style={styles.input}
                placeholder="12"
                keyboardType="decimal-pad"
                value={price}
                onChangeText={(value) => update({ price: value })}
            />

            <TouchableOpacity
                style={styles.button}
                activeOpacity={0.84}
                onPress={continueToLocation}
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
    stepContainer: {
        flexDirection: "row",
        justifyContent: "space-around",
        marginBottom: 25,
    },
    activeStep: {
        width: 35,
        height: 35,
        borderRadius: 18,
        backgroundColor: "#166534",
        justifyContent: "center",
        alignItems: "center",
    },
    stepText: {
        color: "#fff",
        fontWeight: "bold",
    },
    step: {
        width: 35,
        height: 35,
        borderRadius: 18,
        backgroundColor: "#ddd",
    },
    label: {
        fontWeight: "600",
        marginBottom: 8,
        marginTop: 10,
    },
    input: {
        backgroundColor: "#fcfffb",
        borderRadius: 14,
        padding: 15,
        borderWidth: 1,
        borderColor: "#ddd",
    },
    button: {
        backgroundColor: "#166534",
        padding: 18,
        borderRadius: 15,
        alignItems: "center",
        marginTop: 30,
    },
    buttonText: {
        color: "#fff",
        fontWeight: "bold",
        fontSize: 16,
    },
});
