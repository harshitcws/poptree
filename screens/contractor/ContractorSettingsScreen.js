import React from "react";
import DeleteAccountLink from "../../components/DeleteAccountLink";

import {
    ScrollView,
    Text,
    TouchableOpacity,
    StyleSheet,
} from "react-native";


import {
    logoutAndRedirectToRoleSelection,
} from "../../utils/userRoleSession";
export default function ContractorSettingsScreen({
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
                    🔔 Notification Settings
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
                style={styles.logoutButton}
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
        fontSize: 30,
        fontWeight: "bold",
        color: "#145c32",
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

    logoutButton: {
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
