import React from "react";
import DeleteAccountLink from "../../components/DeleteAccountLink";

import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
} from "react-native";


import {
    logoutAndRedirectToRoleSelection,
} from "../../utils/userRoleSession";
export default function SettingsScreen({
    navigation,
}) {

    return (

        <ScrollView style={styles.container}>
            <DeleteAccountLink navigation={navigation} />
            <TouchableOpacity style={styles.item}>
                <Text style={styles.text}>
                    🌐 Language
                </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.item}>
                <Text style={styles.text}>
                    🔔 Notifications
                </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.item}>
                <Text style={styles.text}>
                    🌙 Dark Mode
                </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.item}>
                <Text style={styles.text}>
                    🔒 Privacy Policy
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.logout}
                onPress={() =>
                    logoutAndRedirectToRoleSelection(
                        navigation
                    )
                }
            >

                <Text style={styles.logoutText}>
                    Logout
                </Text>

            </TouchableOpacity>

        </ScrollView>

    );
}

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: "#f5f5f5",
        padding: 20,
    },

    title: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#14532d",
        marginTop: 40,
        marginBottom: 20,
    },

    item: {
        backgroundColor: "#fff",
        padding: 18,
        borderRadius: 14,
        marginBottom: 12,
    },

    text: {
        fontSize: 16,
        fontWeight: "500",
    },

    logout: {
        backgroundColor: "#dc2626",
        padding: 18,
        borderRadius: 14,
        alignItems: "center",
        marginTop: 20,
    },

    logoutText: {
        color: "#fff",
        fontWeight: "bold",
        fontSize: 16,
    },

});
