import React from "react";

import {
    View,
    Text,
    StyleSheet,
    Image,
} from "react-native";

export default function Header() {

    return (

        <View style={styles.container}>

            <Image
                source={require("../assets/images/PopTree_logo.png")}
                style={styles.logo}
                resizeMode="contain"
            />

            <View>

                <Text style={styles.title}>
                    PopTree
                </Text>

                <Text style={styles.subtitle}>
                    Smart Wood Platform
                </Text>

            </View>

        </View>
    );
}

const styles = StyleSheet.create({

    container: {

        flexDirection: "row",

        alignItems: "center",

        backgroundColor: "#14532d",

        paddingTop: 50,

        paddingBottom: 20,

        paddingHorizontal: 20,

        borderBottomLeftRadius: 25,

        borderBottomRightRadius: 25,
    },

    logo: {

        width: 70,

        height: 70,

        marginRight: 15,
    },

    title: {

        color: "#fff",

        fontSize: 24,

        fontWeight: "bold",
    },

    subtitle: {

        color: "#d1fae5",

        marginTop: 4,
    },

});