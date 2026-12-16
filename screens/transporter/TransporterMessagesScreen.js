import React from "react";
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    StyleSheet
} from "react-native";

const chats = [
    {
        id: "1",
        name: "Farmer Ramesh",
        msg: "Truck kab aayega?"
    },
    {
        id: "2",
        name: "Green Nursery",
        msg: "Delivery ready hai"
    }
];

export default function TransporterMessagesScreen() {

    return (
        <View style={styles.container}>
            <FlatList
                data={chats}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <TouchableOpacity style={styles.card}>
                        <Text style={styles.name}>
                            {item.name}
                        </Text>

                        <Text>
                            {item.msg}
                        </Text>
                    </TouchableOpacity>
                )}
            />

        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, paddingTop: 60, backgroundColor: "transparent" },
    title: { fontSize: 28, fontWeight: "bold", paddingHorizontal: 20, color: "#0f766e" },
    card: { backgroundColor: "#fcfffb", padding: 18, borderRadius: 15, margin: 12 },
    name: { fontWeight: "bold" }
});