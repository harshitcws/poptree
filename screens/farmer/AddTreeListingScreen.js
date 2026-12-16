import { useEffect, useRef, useState } from "react";
import { Dimensions, Keyboard, Linking, Platform } from "react-native";

import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";

import ListingMedia from "../../components/ListingMedia";

import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";
import {
    createTreeListing,
    updateTreeListing,
} from "../../utils/firestoreData";

const numericValue = (value) =>
    value === null || value === undefined
        ? ""
        : String(value).replace(/[^0-9.]/g, "");

export default function AddTreeListingScreen({
    navigation,
    route,
}) {
    const listing = route?.params?.listing;
    const isEditing =
        route?.params?.mode === "edit" && Boolean(listing?.id);

    const [treeType, setTreeType] = useState(
        listing?.treeType || ""
    );
    const [treeCount, setTreeCount] = useState(
        numericValue(listing?.trees)
    );
    const [age, setAge] = useState(
        numericValue(listing?.ageYears)
    );
    const [minDiameter, setMinDiameter] = useState(
        numericValue(listing?.minDiameter ?? listing?.diameterInches)
    );
    const [maxDiameter, setMaxDiameter] = useState(
        numericValue(listing?.maxDiameter ?? listing?.diameterInches)
    );
    // Legacy rates are per quintal, not total amounts.
    const [expectedAmount, setExpectedAmount] = useState(
        numericValue(listing?.expectedAmount)
    );
    const [description, setDescription] = useState(
        listing?.description || ""
    );
    const [media, setMedia] = useState({
        uri:
            listing?.mediaUrl ||
            listing?.imageUrl ||
            "",
        type: listing?.mediaType || "image",
        contentType:
            listing?.mediaContentType || "",
    });
    const [location, setLocation] = useState(
        listing?.location || ""
    );
    const [latitude, setLatitude] = useState(
        listing?.latitude ?? null
    );
    const [longitude, setLongitude] = useState(
        listing?.longitude ?? null
    );
    const [isSaving, setIsSaving] = useState(false);
    const [isGettingLocation, setIsGettingLocation] = useState(false);
    const [isLocationFocused, setIsLocationFocused] = useState(false);
    const [keyboardHeight, setKeyboardHeight] = useState(0);
    const scrollViewRef = useRef(null);
    const focusedInputRef = useRef(null);
    const scrollOffsetRef = useRef(0);
    const keyboardTopRef = useRef(null);
    const treeTypeInputRef = useRef(null);
    const treeCountInputRef = useRef(null);
    const ageInputRef = useRef(null);
    const minDiameterInputRef = useRef(null);
    const maxDiameterInputRef = useRef(null);
    const expectedAmountInputRef = useRef(null);
    const descriptionInputRef = useRef(null);
    const locationInputRef = useRef(null);

    const scrollFocusedInputAboveKeyboard = () => {
        const input = focusedInputRef.current;
        const scrollView = scrollViewRef.current;
        if (!input || !scrollView || keyboardTopRef.current === null) return;

        // Measure after Android has resized the window. The older native
        // responder helper runs before that resize on some keyboards, leaving
        // lower fields (especially Location) underneath the keyboard.
        requestAnimationFrame(() => {
            input.measureInWindow((_inputX, inputY, _inputWidth, inputHeight) => {
                scrollView.measureInWindow((_scrollX, scrollY, _scrollWidth, scrollHeight) => {
                    const visibleBottom = Math.min(
                        scrollY + scrollHeight,
                        keyboardTopRef.current
                    );
                    const coveredBy = inputY + inputHeight + 24 - visibleBottom;
                    if (coveredBy > 0) {
                        scrollView.scrollTo({
                            y: Math.max(0, scrollOffsetRef.current + coveredBy),
                            animated: true,
                        });
                    }
                });
            });
        });
    };

    useEffect(() => {
        const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
        const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
        const showSubscription = Keyboard.addListener(showEvent, (event) => {
            setKeyboardHeight(event.endCoordinates?.height || 0);
            keyboardTopRef.current = event.endCoordinates?.screenY
                ?? Dimensions.get("window").height - (event.endCoordinates?.height || 0);
            setTimeout(scrollFocusedInputAboveKeyboard, 80);
        });
        const hideSubscription = Keyboard.addListener(hideEvent, () => {
            setKeyboardHeight(0);
            keyboardTopRef.current = null;
        });
        return () => {
            showSubscription.remove();
            hideSubscription.remove();
        };
    }, []);

    const scrollToFocusedInput = (inputRef) => {
        focusedInputRef.current = inputRef.current;
        // Re-measure after the keyboard animation as well as after focus. This
        // covers keyboards whose final height arrives after onFocus.
        setTimeout(scrollFocusedInputAboveKeyboard, 350);
    };

    const pickMediaType = async (mediaType) => {
        const permission =
            await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
            Alert.alert(
                "Permission needed",
                "Allow photo and video access to add tree media."
            );
            return;
        }

        const result =
            await ImagePicker.launchImageLibraryAsync({
                mediaTypes: [mediaType],
                allowsEditing: false,
                quality: 0.8,
                videoMaxDuration: 60,
            });

        if (!result.canceled && result.assets?.length) {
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

    const pickMedia = () => {
        Alert.alert(
            "Upload Photo or Video",
            "Choose the type of media to add.",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Photo", onPress: () => pickMediaType("images") },
                { text: "Video", onPress: () => pickMediaType("videos") },
            ]
        );
    };

    const getLocation = async () => {
        if (isGettingLocation) return;
        setIsGettingLocation(true);
        try {
            let permission = await Location.getForegroundPermissionsAsync();
            if (permission.status !== "granted") {
                permission = await Location.requestForegroundPermissionsAsync();
            }
            if (permission.status !== "granted") {
                Alert.alert(
                    "Location permission needed",
                    permission.canAskAgain
                        ? "Allow location access to attach the tree location."
                        : "Enable location permission for PopTree in Settings.",
                    permission.canAskAgain
                        ? [{ text: "OK" }]
                        : [{ text: "Cancel", style: "cancel" }, { text: "Open Settings", onPress: () => Linking.openSettings() }]
                );
                return;
            }
            if (!(await Location.hasServicesEnabledAsync())) {
                Alert.alert("Turn on Location", "Enable your device location and try again.");
                return;
            }
            let currentLocation;
            try {
                currentLocation = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced,
                    timeout: 15000,
                });
            } catch {
                currentLocation = await Location.getLastKnownPositionAsync();
                if (!currentLocation) throw new Error("No recent GPS fix.");
            }
            const nextLatitude =
                currentLocation.coords.latitude;
            const nextLongitude =
                currentLocation.coords.longitude;

            setLatitude(nextLatitude);
            setLongitude(nextLongitude);
            let address = "";
            try {
                const [place] = await Location.reverseGeocodeAsync({ latitude: nextLatitude, longitude: nextLongitude });
                address = [place?.name, place?.street, place?.district, place?.city, place?.region]
                    .filter(Boolean).filter((part, index, all) => all.indexOf(part) === index).join(", ");
            } catch { /* Coordinates still provide a valid location if geocoding is unavailable. */ }
            setLocation(address || `${nextLatitude.toFixed(5)}, ${nextLongitude.toFixed(5)}`);
        } catch {
            Alert.alert(
                "Location unavailable",
                "Check your GPS signal or enter the village and district manually."
            );
        } finally {
            setIsGettingLocation(false);
        }
    };

    const handlePublish = async () => {
        if (isSaving) {
            return;
        }

        setIsSaving(true);

        try {
            const values = {
                treeType,
                treeCount,
                age,
                minDiameter,
                maxDiameter,
                expectedAmount,
                description,
                mediaUri: media.uri,
                mediaType: media.type,
                mediaContentType: media.contentType,
                location,
                latitude,
                longitude,
            };

            if (isEditing) {
                await updateTreeListing(listing, values);
            } else {
                await createTreeListing(values);
            }

            if (isEditing) {
                Alert.alert("Success", "Tree listing updated.", [
                    { text: "OK", onPress: () => navigation.navigate("MyListings") },
                ]);
            } else {
                navigation.reset({
                    index: 0,
                    routes: [{ name: "FarmerHome" }],
                });
            }
        } catch (error) {
            Alert.alert(
                "Could not save listing",
                getFirebaseErrorMessage(error)
            );
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
        >
        <ScrollView
            ref={scrollViewRef}
            style={styles.container}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "none"}
            onScroll={(event) => {
                scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
            }}
            scrollEventThrottle={16}
        >
            <Text style={styles.formHint}>Enter tree variety and number of trees to publish.</Text>
            <Text style={styles.label}>Tree Type / Variety <Text style={styles.required}>*</Text></Text>
            <TextInput
                ref={treeTypeInputRef}
                placeholder="Poplar 109/110"
                style={styles.input}
                value={treeType}
                onChangeText={setTreeType}
                returnKeyType="next"
                onFocus={() => scrollToFocusedInput(treeTypeInputRef)}
                onSubmitEditing={() => treeCountInputRef.current?.focus()}
                accessibilityLabel="Tree type or variety, required"
            />

            <Text style={styles.label}>Number of Trees <Text style={styles.required}>*</Text></Text>
            <TextInput
                ref={treeCountInputRef}
                placeholder="150"
                keyboardType="number-pad"
                style={styles.input}
                value={treeCount}
                onChangeText={setTreeCount}
                returnKeyType="next"
                onFocus={() => scrollToFocusedInput(treeCountInputRef)}
                onSubmitEditing={() => ageInputRef.current?.focus()}
                accessibilityLabel="Number of trees, required"
            />

            <Text style={styles.label}>Tree Age (Years)</Text>
            <TextInput
                ref={ageInputRef}
                placeholder="5"
                keyboardType="decimal-pad"
                style={styles.input}
                value={age}
                onChangeText={setAge}
                onFocus={() => scrollToFocusedInput(ageInputRef)}
            />

            <View style={styles.diameterRow}>
                <View style={styles.diameterField}>
                    <Text style={styles.label}>Min Diameter (Inch)</Text>
                    <TextInput
                        ref={minDiameterInputRef}
                        accessibilityLabel="Min Diameter (Inch)"
                        placeholder="12"
                        keyboardType="decimal-pad"
                        style={styles.input}
                        value={minDiameter}
                        onChangeText={setMinDiameter}
                        onFocus={() => scrollToFocusedInput(minDiameterInputRef)}
                    />
                </View>
                <View style={styles.diameterField}>
                    <Text style={styles.label}>Max Diameter (Inch)</Text>
                    <TextInput
                        ref={maxDiameterInputRef}
                        accessibilityLabel="Max Diameter (Inch)"
                        placeholder="18"
                        keyboardType="decimal-pad"
                        style={styles.input}
                        value={maxDiameter}
                        onChangeText={setMaxDiameter}
                        onFocus={() => scrollToFocusedInput(maxDiameterInputRef)}
                    />
                </View>
            </View>

            <Text style={styles.label}>
                Expected Amount (Total Amount)
            </Text>
            <TextInput
                ref={expectedAmountInputRef}
                accessibilityLabel="Expected Amount (Total Amount)"
                placeholder="187500"
                keyboardType="decimal-pad"
                style={styles.input}
                value={expectedAmount}
                onChangeText={setExpectedAmount}
                onFocus={() => scrollToFocusedInput(expectedAmountInputRef)}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
                ref={descriptionInputRef}
                placeholder="Write details..."
                multiline
                numberOfLines={4}
                style={styles.descriptionInput}
                value={description}
                onChangeText={setDescription}
                onFocus={() => scrollToFocusedInput(descriptionInputRef)}
            />

            <TouchableOpacity
                style={styles.secondaryButton}
                activeOpacity={0.82}
                onPress={pickMedia}
                disabled={isSaving}
            >
                <Text style={styles.secondaryButtonText}>
                    {media.uri
                        ? "Change Photo or Video"
                        : "Upload Photo or Video"}
                </Text>
            </TouchableOpacity>

            {media.uri ? (
                <ListingMedia
                    uri={media.uri}
                    mediaType={media.type}
                    contentType={media.contentType}
                    style={styles.previewMedia}
                    nativeControls
                />
            ) : null}

            <Text style={styles.label}>Location</Text>
            <TextInput
                ref={locationInputRef}
                placeholder="Village, district"
                style={styles.input}
                value={location}
                onChangeText={setLocation}
                onFocus={() => {
                    setIsLocationFocused(true);
                    scrollToFocusedInput(locationInputRef);
                }}
                onBlur={() => setIsLocationFocused(false)}
            />
            <View
                pointerEvents="none"
                style={{
                    height: isLocationFocused && keyboardHeight > 0
                        ? Math.max(96, keyboardHeight + 24)
                        : 0,
                }}
            />

            <TouchableOpacity
                style={styles.secondaryButton}
                activeOpacity={0.82}
                onPress={getLocation}
                disabled={isSaving || isGettingLocation}
            >
                {isGettingLocation
                    ? <ActivityIndicator color="#166534" />
                    : <Text style={styles.secondaryButtonText}>Use Current GPS Location</Text>}
            </TouchableOpacity>

            <TouchableOpacity
                style={[
                    styles.publishButton,
                    isSaving && styles.disabledButton,
                ]}
                activeOpacity={0.84}
                onPress={handlePublish}
                disabled={isSaving}
            >
                {isSaving ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.publishButtonText}>
                        {isEditing
                            ? "Update Listing"
                            : "Publish Listing"}
                    </Text>
                )}
            </TouchableOpacity>
        </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "transparent",
    },
    content: {
        padding: 20,
        paddingBottom: 80,
    },
    label: {
        fontSize: 16,
        fontWeight: "600",
        marginBottom: 10,
        color: "#111",
    },
    formHint: {
        color: "#52605a",
        fontSize: 14,
        marginBottom: 18,
    },
    required: {
        color: "#b42318",
        fontSize: 14,
    },
    input: {
        backgroundColor: "#fcfffb",
        padding: 16,
        borderRadius: 16,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: "#ddd",
        fontSize: 16,
    },
    diameterRow: {
        flexDirection: "row",
        gap: 12,
    },
    diameterField: {
        flex: 1,
        minWidth: 0,
    },
    descriptionInput: {
        backgroundColor: "#fcfffb",
        padding: 16,
        borderRadius: 16,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: "#ddd",
        minHeight: 120,
        textAlignVertical: "top",
    },
    secondaryButton: {
        backgroundColor: "#fcfffb",
        padding: 17,
        borderRadius: 16,
        alignItems: "center",
        marginBottom: 20,
        borderWidth: 1,
        borderColor: "#d1fae5",
    },
    secondaryButtonText: {
        fontWeight: "700",
        color: "#14532d",
    },
    previewMedia: {
        width: "100%",
        height: 220,
        borderRadius: 16,
        marginBottom: 20,
    },
    publishButton: {
        minHeight: 58,
        backgroundColor: "#14532d",
        padding: 18,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
    },
    disabledButton: {
        opacity: 0.65,
    },
    publishButtonText: {
        color: "#fff",
        fontSize: 17,
        fontWeight: "bold",
    },
});
