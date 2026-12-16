import React from "react";

import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
} from "react-native";

const chats = [

    {
        id: "1",
        name: "Ramesh Kumar",
        role: "Farmer",
        lastMessage: "Sir, 150 Poplar trees available.",
        time: "10:45 AM",
    },

    {
        id: "2",
        name: "Suraj Farmer",
        role: "Farmer",
        lastMessage: "Rate kitna final hoga?",
        time: "09:20 AM",
    },

    {
        id: "3",
        name: "Green Nursery",
        role: "Nursery",
        lastMessage: "Plants ready for dispatch.",
        time: "Yesterday",
    },

];

export default function ContractorMessagesScreen() {

    return (

        <View style={styles.container}>
            <FlatList
                data={chats}
                keyExtractor={(item) => item.id}

                renderItem={({ item }) => (

                    <TouchableOpacity
                        style={styles.chatCard}
                    >

                        <View style={styles.avatar}>

                            <Text style={styles.avatarText}>
                                {item.name.charAt(0)}
                            </Text>

                        </View>

                        <View style={styles.chatInfo}>

                            <Text style={styles.name}>
                                {item.name}
                            </Text>

                            <Text style={styles.role}>
                                {item.role}
                            </Text>

                            <Text style={styles.message}>
                                {item.lastMessage}
                            </Text>

                        </View>

                        <Text style={styles.time}>
                            {item.time}
                        </Text>

                    </TouchableOpacity>

                )}
            />

        </View>

    );
}

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: "transparent",
        paddingTop: 60,
    },

    header: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#145c32",
        paddingHorizontal: 20,
        marginBottom: 20,
    },

    chatCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#fcfffb",
        marginHorizontal: 15,
        marginBottom: 12,
        borderRadius: 16,
        padding: 15,
        elevation: 2,
    },

    avatar: {
        width: 55,
        height: 55,
        borderRadius: 30,
        backgroundColor: "#145c32",
        justifyContent: "center",
        alignItems: "center",
    },

    avatarText: {
        color: "#fff",
        fontSize: 22,
        fontWeight: "bold",
    },

    chatInfo: {
        flex: 1,
        marginLeft: 15,
    },

    name: {
        fontSize: 16,
        fontWeight: "bold",
        color: "#111",
    },

    role: {
        color: "#777",
        fontSize: 12,
        marginTop: 2,
    },

    message: {
        marginTop: 6,
        color: "#444",
    },

    time: {
        color: "#777",
        fontSize: 12,
    },

});