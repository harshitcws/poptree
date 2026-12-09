
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

export default function CommonHeader({

    navigation,

    title = "Sharma Traders",

    subtitle = "Welcome Back,",

    notificationScreen = "Notifications",

}) {

    return (

        <View style={styles.headerCard}>
            {/* LEFT SPACER */}

            <View style={styles.leftSpacer} />

            {/* CENTER */}

            <View style={styles.textContainer}>

                <Text style={styles.subtitle}>
                    {subtitle}
                </Text>

                <Text style={styles.title}>
                    {title}
                </Text>

            </View>

            {/* RIGHT BELL */}

            <TouchableOpacity
                style={styles.iconContainer}
                onPress={() =>
                    navigation.navigate(notificationScreen)
                }
            >

                <Ionicons
                    name="notifications-outline"
                    size={26}
                    color="#166534"
                />

                {/* Notification Badge */}

                <View style={styles.badge}>

                    <Text style={styles.badgeText}>
                        3
                    </Text>

                </View>

            </TouchableOpacity>

        </View>

    );

}

const styles = StyleSheet.create({

    
    leftSpacer: {
        width: 48,
        height: 48,
    },

headerCard: {

        backgroundColor: "#fff",

        marginHorizontal: 20,

        marginTop: 20,

        borderRadius: 24,

        paddingVertical: 18,

        paddingHorizontal: 18,

        flexDirection: "row",

        alignItems: "center",

        shadowColor: "#000",

        shadowOffset: {
            width: 0,
            height: 2,
        },

        shadowOpacity: 0.08,

        shadowRadius: 8,

        elevation: 5,

    },

    iconContainer: {

        width: 48,

        height: 48,

        borderRadius: 14,

        backgroundColor: "#F3F4F6",
    },

    textContainer: {
        flex: 1,
        marginHorizontal: 12,
    },

    title: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#166534",
    },

})