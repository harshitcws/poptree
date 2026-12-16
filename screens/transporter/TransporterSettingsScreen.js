import React from "react";
import DeleteAccountLink from "../../components/DeleteAccountLink";

import {
    ScrollView,
    TouchableOpacity,
    Text,
    StyleSheet,
} from "react-native";


import {
    logoutAndRedirectToRoleSelection,
} from "../../utils/userRoleSession";
export default function TransporterSettingsScreen({
    navigation,
}) {

    return (

        <ScrollView style={styles.container}>
            <DeleteAccountLink navigation={navigation} />
            <TouchableOpacity style={styles.item}>
                <Text style={styles.itemText}>
                    🌐 Language
                </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.item}>
                <Text style={styles.itemText}>
                    🔔 Notifications
                </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.item}>
                <Text style={styles.itemText}>
                    🌙 Dark Mode
                </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.item}>
                <Text style={styles.itemText}>
                    🔒 Privacy Policy
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.logoutBtn}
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
        backgroundColor: "transparent",
        padding: 20,
    },

    title: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#0f766e",
        marginTop: 40,
        marginBottom: 20,
    },

    item: {
        backgroundColor: "#fcfffb",
        padding: 18,
        borderRadius: 14,
        marginBottom: 12,
    },

    itemText: {
        fontSize: 16,
        fontWeight: "500",
    },

    logoutBtn: {
        backgroundColor: "#dc2626",
        padding: 18,
        borderRadius: 14,
        alignItems: "center",
        marginTop: 20,
    },

    logoutText: {
        color: "#fff",
        fontWeight: "bold",
    },

});
