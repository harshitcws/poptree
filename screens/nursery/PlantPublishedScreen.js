import React from "react";

import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

export default function PlantPublishedScreen({
    navigation,
}) {
    return (
        <View style={styles.container}>
            <View style={styles.iconCircle}>
                <Ionicons
                    name="checkmark"
                    size={42}
                    color="#fff"
                />
            </View>
            <Text style={styles.title}>
                Nursery Listing Published
            </Text>
            <Text style={styles.message}>
                Your listing is live and will appear on Farmer and
                Contractor dashboards.
            </Text>

            <TouchableOpacity
                style={styles.button}
                onPress={() =>
                    navigation.navigate("NurseryListings")
                }
            >
                <Text style={styles.buttonText}>
                    View My Listings
                </Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
        backgroundColor: "transparent",
    },
    iconCircle: {
        width: 76,
        height: 76,
        borderRadius: 38,
        backgroundColor: "#166534",
        alignItems: "center",
        justifyContent: "center",
    },
    title: {
        fontSize: 24,
        fontWeight: "bold",
        marginTop: 20,
        textAlign: "center",
        color: "#14532d",
    },
    message: {
        color: "#555",
        lineHeight: 22,
        textAlign: "center",
        marginTop: 10,
    },
    button: {
        backgroundColor: "#166534",
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 15,
        marginTop: 30,
    },
    buttonText: {
        color: "#fff",
        fontWeight: "bold",
    },
});