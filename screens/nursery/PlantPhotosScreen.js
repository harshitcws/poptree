import React, { useState } from "react";

import {
    Alert,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import * as ImagePicker from "expo-image-picker";

import ListingMedia from "../../components/ListingMedia";

export default function PlantPhotosScreen({
    navigation,
    route,
}) {
    const plantDraft = route?.params?.plantDraft || {};
    const [media, setMedia] = useState({
        uri:
            plantDraft.mediaUri ||
            plantDraft.imageUri ||
            "",
        type: plantDraft.mediaType || "image",
        contentType:
            plantDraft.mediaContentType ||
            plantDraft.imageContentType ||
            "",
    });

    const pickMedia = async () => {
        const permission =
            await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
            Alert.alert(
                "Permission needed",
                "Allow photo and video access to add plant media."
            );
            return;
        }

        const result =
            await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images", "videos"],
                allowsEditing: false,
                quality: 0.8,
                videoMaxDuration: 60,
            });

        if (!result.canceled) {
            const asset = result.assets[0];

            setMedia({
                uri: asset.uri,
                type:
                    asset.type === "video"
                        ? "video"
                        : "image",
                contentType: asset.mimeType || "",
            });
        }
    };

    return (
        <View style={styles.container}>
            <TouchableOpacity
                style={styles.uploadBox}
                activeOpacity={0.84}
                onPress={pickMedia}
            >
                {media.uri ? (
                    <ListingMedia
                        uri={media.uri}
                        mediaType={media.type}
                        contentType={media.contentType}
                        style={styles.media}
                        nativeControls
                    />
                ) : (
                    <Text style={styles.uploadText}>
                        Select Plant Photo or Video
                    </Text>
                )}
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.button}
                onPress={() =>
                    navigation.navigate("PlantReview", {
                        plantDraft: {
                            ...plantDraft,
                            mediaUri: media.uri,
                            mediaType: media.type,
                            mediaContentType:
                                media.contentType,
                        },
                    })
                }
            >
                <Text style={styles.buttonText}>
                    Review Listing
                </Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: "#f5f5f5",
    },
    uploadBox: {
        height: 220,
        backgroundColor: "#fff",
        borderRadius: 18,
        justifyContent: "center",
        alignItems: "center",
        overflow: "hidden",
        borderWidth: 1,
        borderColor: "#d1fae5",
    },
    media: {
        width: "100%",
        height: "100%",
    },
    uploadText: {
        color: "#166534",
        fontWeight: "700",
    },
    button: {
        backgroundColor: "#166534",
        padding: 18,
        borderRadius: 15,
        marginTop: 25,
        alignItems: "center",
    },
    buttonText: {
        color: "#fff",
        fontWeight: "bold",
    },
});