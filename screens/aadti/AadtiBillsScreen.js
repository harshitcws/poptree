import {
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
    subscribeToAadtiBills,
    updateAadtiBillStatus,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";
import {
    AadtiMetricCard,
    AadtiStatusBadge,
    aadtiStyles,
} from "./AadtiShared";

const money = (value) =>
    `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function AadtiBillsScreen({
    navigation,
}) {
    const [bills, setBills] = useState([]);
    const insets = useSafeAreaInsets();
    const [isLoading, setIsLoading] = useState(true);
    const [busyBillId, setBusyBillId] = useState("");

    useEffect(() => {
        return subscribeToAadtiBills(
            (items) => {
                setBills(items);
                setIsLoading(false);
            },
            (error) => {
                setIsLoading(false);
                Alert.alert(
                    "Could not load bills",
                    getFirebaseErrorMessage(error)
                );
            }
        );
    }, []);

    const markPaid = async (bill) => {
        setBusyBillId(bill.id);

        try {
            await updateAadtiBillStatus(bill, "paid");
        } catch (error) {
            Alert.alert(
                "Could not update bill",
                getFirebaseErrorMessage(error)
            );
        } finally {
            setBusyBillId("");
        }
    };

    const pendingCount = bills.filter(
        (bill) => bill.status === "pending"
    ).length;
    const collected = bills
        .filter((bill) => bill.status === "paid")
        .reduce(
            (sum, bill) => sum + Number(bill.totalAmount || 0),
            0
        );
    const commission = bills.reduce(
        (sum, bill) => sum + Number(bill.commission || 0),
        0
    );

    return (
        <View style={aadtiStyles.screen}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    aadtiStyles.scrollContent,
                    {
                        paddingBottom: 110 + insets.bottom,
                    },
                ]}
            >
                <View style={aadtiStyles.metricGrid}>
                    <AadtiMetricCard
                        label="Total Bills"
                        value={String(bills.length)}
                        icon="receipt-outline"
                    />
                    <AadtiMetricCard
                        label="Pending"
                        value={String(pendingCount)}
                        icon="time-outline"
                    />
                    <AadtiMetricCard
                        label="Collected"
                        value={money(collected)}
                        icon="wallet-outline"
                    />
                    <AadtiMetricCard
                        label="Commission"
                        value={money(commission)}
                        icon="cash-outline"
                    />
                </View>

                <TouchableOpacity
                    style={aadtiStyles.primaryButton}
                    onPress={() =>
                        navigation.navigate("CreateBill")
                    }
                >
                    <Ionicons
                        name="add-circle-outline"
                        size={20}
                        color="#fff"
                    />
                    <Text style={aadtiStyles.primaryButtonText}>
                        Create New Bill
                    </Text>
                </TouchableOpacity>

                <Text style={aadtiStyles.sectionTitle}>
                    Recent Bills
                </Text>

                {isLoading ? (
                    <ActivityIndicator
                        color="#166534"
                        size="large"
                    />
                ) : null}

                {!isLoading && bills.length === 0 ? (
                    <View style={aadtiStyles.card}>
                        <Text style={aadtiStyles.cardTitle}>
                            No bills yet
                        </Text>
                        <Text style={aadtiStyles.cardSubtitle}>
                            Generated bills will be stored here.
                        </Text>
                    </View>
                ) : null}

                {bills.map((bill) => (
                    <View
                        key={bill.id}
                        style={aadtiStyles.card}
                    >
                        <View style={aadtiStyles.cardRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={aadtiStyles.cardTitle}>
                                    {bill.farmerName}
                                </Text>
                                <Text
                                    style={
                                        aadtiStyles.cardSubtitle
                                    }
                                >
                                    {bill.billNumber} - {bill.village}
                                </Text>
                            </View>
                            <AadtiStatusBadge
                                label={bill.status}
                                tone={
                                    bill.status === "paid"
                                        ? "green"
                                        : "yellow"
                                }
                            />
                        </View>

                        <Text style={aadtiStyles.amountText}>
                            {money(bill.totalAmount)}
                        </Text>
                        <Text style={aadtiStyles.cardSubtitle}>
                            {bill.item} - {bill.quantity} units
                        </Text>

                        {bill.status === "pending" ? (
                            <TouchableOpacity
                                style={[
                                    aadtiStyles.ghostButton,
                                    { marginTop: 14 },
                                ]}
                                disabled={Boolean(busyBillId)}
                                onPress={() => markPaid(bill)}
                            >
                                <Ionicons
                                    name="checkmark-circle-outline"
                                    size={18}
                                    color="#166534"
                                />
                                <Text
                                    style={
                                        aadtiStyles.ghostButtonText
                                    }
                                >
                                    Mark Paid
                                </Text>
                            </TouchableOpacity>
                        ) : null}
                    </View>
                ))}
            </ScrollView>

        </View>
    );
}
