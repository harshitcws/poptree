import React, { useState } from "react";

import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
} from "react-native";

import * as ImagePicker from "expo-image-picker";

import ListingMedia from "../../components/ListingMedia";
import PlantFlowProgress from "../../components/PlantFlowProgress";
import usePlantDraft from "../../hooks/usePlantDraft";

export default function PlantPhotosScreen({
    navigation,
    route,
}) {
    const { draft, update, flowKey } = usePlantDraft(route);
    const media = {
        uri: draft.mediaUri || draft.imageUri || "",
        type: draft.mediaType || "image",
        contentType: draft.mediaContentType || draft.imageContentType || "",
    };
    const [isPicking, setIsPicking] = useState(false);

    const pickMedia = async () => {
        if (isPicking) return;
        setIsPicking(true);
        try {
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
            const asset = result.assets?.[0];
            if (!asset?.uri) return;

            update({
                mediaUri: asset.uri,
                mediaType:
                    asset.type === "video"
                        ? "video"
                        : "image",
                mediaContentType: asset.mimeType || "",
            });
        }
        } catch (error) {
            Alert.alert("Could not open media", "Please try selecting a photo or video again.");
        } finally {
            setIsPicking(false);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <PlantFlowProgress current={3} />
            <Text style={styles.heading}>Plant photos and video</Text>
            <Text style={styles.hint}>Add a clear photo or video to help buyers see your plants.</Text>
            <TouchableOpacity
                style={styles.uploadBox}
                activeOpacity={0.84}
                onPress={pickMedia}
                disabled={isPicking}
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
            {media.uri ? <TouchableOpacity style={styles.changeButton} onPress={pickMedia} disabled={isPicking}>
                <Text style={styles.uploadText}>Change media</Text>
            </TouchableOpacity> : null}

            <TouchableOpacity
                style={styles.button}
                onPress={() =>
                    navigation.navigate("PlantReview", { flowKey, plantDraft: draft })
                }
            >
                <Text style={styles.buttonText}>
                    Review Listing
                </Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "transparent",
    },
    content: { padding: 20, paddingBottom: 50 },
    heading: { color: "#172b1d", fontSize: 20, fontWeight: "800" },
    hint: { color: "#536658", fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: 14 },
    changeButton: { alignItems: "center", padding: 12 },
    uploadBox: {
        height: 220,
        backgroundColor: "#fcfffb",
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
