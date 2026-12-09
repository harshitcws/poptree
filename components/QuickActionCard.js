import React from "react";

import {
    TouchableOpacity,
    Text,
    StyleSheet,
} from "react-native";

export default function QuickActionCard({

    title,
    icon,

}) {

    return (

        <TouchableOpacity style={styles.card}>

            <Text style={styles.icon}>
                {icon}
            </Text>

            <Text style={styles.title}>
                {title}
            </Text>

        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({

    card: {

        backgroundColor: "#fff",

        width: "47%",

        padding: 20,

        borderRadius: 20,

        marginBottom: 15,

        elevation: 3,
    },

    icon: {

        fontSize: 32,

        marginBottom: 15,
    },

    title: {

        fontSize: 16,

        fontWeight: "600",

        color: "#111",
    },

});