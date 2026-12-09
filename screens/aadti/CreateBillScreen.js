import {
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
    createAadtiBill,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";
import {
    AadtiBottomNav,
    aadtiColors,
    aadtiStyles,
} from "./AadtiShared";

export default function CreateBillScreen({
    navigation,
}) {
    const insets = useSafeAreaInsets();
    const [farmerName, setFarmerName] = useState("");
    const [mobile, setMobile] = useState("");
    const [village, setVillage] = useState("");
    const [item, setItem] = useState("");
    const [quantity, setQuantity] = useState("");
    const [rate, setRate] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    const totalAmount =
        Number(quantity || 0) * Number(rate || 0);
    const commission = totalAmount * 0.025;
    const gst = totalAmount * 0.02;
    const netAmount =
        totalAmount - commission - gst;

    const generateBill = async () => {
        if (isSaving) {
            return;
        }

        setIsSaving(true);

        try {
            const bill = await createAadtiBill({
                farmerName,
                mobile,
                village,
                item,
                quantity,
                rate,
            });

            navigation.replace("BillSuccess", {
                bill,
            });
        } catch (error) {
            Alert.alert(
                "Could not generate bill",
                getFirebaseErrorMessage(error)
            );
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <KeyboardAvoidingView style={aadtiStyles.screen} behavior={Platform.OS === "ios" ? "padding" : "height"}>
            <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    aadtiStyles.scrollContent,
                    {
                        paddingBottom: 110 + insets.bottom,
                    },
                ]}
            >
                <Text style={aadtiStyles.sectionTitle}>
                    Farmer Details
                </Text>

                <View style={aadtiStyles.card}>
                    <TextInput
                        style={styles.input}
                        placeholder="Farmer Name"
                        value={farmerName}
                        onChangeText={setFarmerName}
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Mobile Number"
                        keyboardType="phone-pad"
                        maxLength={13}
                        value={mobile}
                        onChangeText={setMobile}
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Village"
                        value={village}
                        onChangeText={setVillage}
                    />
                </View>

                <Text style={aadtiStyles.sectionTitle}>
                    Wood Details
                </Text>

                <View style={aadtiStyles.card}>
                    <TextInput
                        style={styles.input}
                        placeholder="Item"
                        value={item}
                        onChangeText={setItem}
                    />
                    <View style={styles.row}>
                        <TextInput
                            style={styles.smallInput}
                            placeholder="Quantity"
                            keyboardType="decimal-pad"
                            value={quantity}
                            onChangeText={setQuantity}
                        />
                        <TextInput
                            style={styles.smallInput}
                            placeholder="Rate"
                            keyboardType="decimal-pad"
                            value={rate}
                            onChangeText={setRate}
                        />
                    </View>
                </View>

                <View style={aadtiStyles.card}>
                    <Text style={aadtiStyles.cardTitle}>
                        Bill Summary
                    </Text>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>
                            Total Amount
                        </Text>
                        <Text style={styles.summaryValue}>
                            Rs {totalAmount.toFixed(2)}
                        </Text>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>
                            Aadti Commission (2.5%)
                        </Text>
                        <Text style={styles.summaryValue}>
                            Rs {commission.toFixed(2)}
                        </Text>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>
                            GST (2%)
                        </Text>
                        <Text style={styles.summaryValue}>
                            Rs {gst.toFixed(2)}
                        </Text>
                    </View>
                    <View style={styles.netRow}>
                        <Text style={styles.netLabel}>
                            Net Amount
                        </Text>
                        <Text style={styles.netAmount}>
                            Rs {netAmount.toFixed(2)}
                        </Text>
                    </View>
                </View>

                <TouchableOpacity
                    style={[
                        aadtiStyles.primaryButton,
                        isSaving && styles.disabledButton,
                    ]}
                    disabled={isSaving}
                    onPress={generateBill}
                >
                    {isSaving ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <>
                            <Ionicons
                                name="checkmark-circle-outline"
                                size={20}
                                color="#fff"
                            />
                            <Text
                                style={
                                    aadtiStyles.primaryButtonText
                                }
                            >
                                Generate Bill
                            </Text>
                        </>
                    )}
                </TouchableOpacity>
            </ScrollView>

            <AadtiBottomNav
                navigation={navigation}
                active="Bills"
                bottomInset={insets.bottom}
            />
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    input: {
        backgroundColor: "#f9fafb",
        padding: 15,
        borderRadius: 15,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: "#e5e7eb",
    },
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
    },
    smallInput: {
        backgroundColor: "#f9fafb",
        padding: 15,
        borderRadius: 15,
        width: "48%",
        borderWidth: 1,
        borderColor: "#e5e7eb",
    },
    summaryRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: "#f3f4f6",
    },
    summaryLabel: {
        color: "#555",
        flex: 1,
    },
    summaryValue: {
        color: "#111",
        fontWeight: "700",
    },
    netRow: {
        backgroundColor: "#f0fdf4",
        borderRadius: 14,
        padding: 14,
        marginTop: 14,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    netLabel: {
        color: aadtiColors.primary,
        fontWeight: "700",
    },
    netAmount: {
        color: aadtiColors.primary,
        fontSize: 20,
        fontWeight: "bold",
    },
    disabledButton: {
        opacity: 0.65,
    },
});
