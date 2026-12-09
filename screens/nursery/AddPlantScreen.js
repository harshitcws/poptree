import React, { useState } from "react";

import {
    Alert,
    KeyboardAvoidingView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    Platform,
    View,
} from "react-native";

export default function AddPlantScreen({
    navigation,
}) {
    const [plantType, setPlantType] = useState("");
    const [variety, setVariety] = useState("");
    const [age, setAge] = useState("");
    const [quantity, setQuantity] = useState("");
    const [price, setPrice] = useState("");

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

        navigation.navigate("PlantLocation", {
            plantDraft: {
                plantType,
                variety,
                age,
                quantity,
                price,
            },
        });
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
            <View style={styles.stepContainer}>
                <View style={styles.activeStep}>
                    <Text style={styles.stepText}>1</Text>
                </View>
                <View style={styles.step} />
                <View style={styles.step} />
                <View style={styles.step} />
            </View>

            <Text style={styles.label}>Plant Type</Text>
            <TextInput
                style={styles.input}
                placeholder="Poplar Plants"
                value={plantType}
                onChangeText={setPlantType}
            />

            <Text style={styles.label}>Variety</Text>
            <TextInput
                style={styles.input}
                placeholder="Poplar S-7"
                value={variety}
                onChangeText={setVariety}
            />

            <Text style={styles.label}>Plant Age</Text>
            <TextInput
                style={styles.input}
                placeholder="6-8 Months"
                value={age}
                onChangeText={setAge}
            />

            <Text style={styles.label}>
                Available Quantity
            </Text>
            <TextInput
                style={styles.input}
                placeholder="5000"
                keyboardType="number-pad"
                value={quantity}
                onChangeText={setQuantity}
            />

            <Text style={styles.label}>
                Price Per Plant (Rs)
            </Text>
            <TextInput
                style={styles.input}
                placeholder="12"
                keyboardType="decimal-pad"
                value={price}
                onChangeText={setPrice}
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
        backgroundColor: "#f5f5f5",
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
        backgroundColor: "#fff",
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
