import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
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
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";
import {
    AadtiBottomNav,
    AadtiMetricCard,
    AadtiStatusBadge,
    aadtiStyles,
} from "./AadtiShared";

const money = (value) =>
    `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function AadtiFarmersScreen({
    navigation,
}) {
    const insets = useSafeAreaInsets();
    const [bills, setBills] = useState([]);

    useEffect(() => {
        return subscribeToAadtiBills(
            setBills,
            (error) =>
                Alert.alert(
                    "Could not load farmers",
                    getFirebaseErrorMessage(error)
                )
        );
    }, []);

    const farmers = useMemo(() => {
        const byPhone = new Map();

        bills.forEach((bill) => {
            const existing = byPhone.get(bill.farmerPhone) || {
                name: bill.farmerName,
                village: bill.village,
                mobile: bill.farmerPhone,
                bills: 0,
                value: 0,
                hasPending: false,
            };

            existing.bills += 1;
            existing.value += Number(bill.totalAmount || 0);
            existing.hasPending =
                existing.hasPending ||
                bill.status === "pending";
            byPhone.set(bill.farmerPhone, existing);
        });

        return Array.from(byPhone.values());
    }, [bills]);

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
                        label="Total Farmers"
                        value={String(farmers.length)}
                        icon="people-outline"
                    />
                    <AadtiMetricCard
                        label="Total Bills"
                        value={String(bills.length)}
                        icon="receipt-outline"
                    />
                </View>

                <TouchableOpacity
                    style={aadtiStyles.ghostButton}
                    onPress={() =>
                        navigation.navigate("CreateBill")
                    }
                >
                    <Ionicons
                        name="receipt-outline"
                        size={18}
                        color="#166534"
                    />
                    <Text style={aadtiStyles.ghostButtonText}>
                        Start a bill for a farmer
                    </Text>
                </TouchableOpacity>

                <Text style={aadtiStyles.sectionTitle}>
                    Farmer List
                </Text>

                {farmers.length === 0 ? (
                    <View style={aadtiStyles.card}>
                        <Text style={aadtiStyles.cardTitle}>
                            No farmer records
                        </Text>
                        <Text style={aadtiStyles.cardSubtitle}>
                            Farmer history is created from saved
                            bills.
                        </Text>
                    </View>
                ) : null}

                {farmers.map((farmer) => (
                    <View
                        key={farmer.mobile}
                        style={aadtiStyles.card}
                    >
                        <View style={aadtiStyles.cardRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={aadtiStyles.cardTitle}>
                                    {farmer.name}
                                </Text>
                                <Text
                                    style={
                                        aadtiStyles.cardSubtitle
                                    }
                                >
                                    {farmer.village} - {farmer.mobile}
                                </Text>
                            </View>
                            <AadtiStatusBadge
                                label={
                                    farmer.hasPending
                                        ? "Due"
                                        : "Active"
                                }
                                tone={
                                    farmer.hasPending
                                        ? "yellow"
                                        : "green"
                                }
                            />
                        </View>
                        <Text style={aadtiStyles.amountText}>
                            {money(farmer.value)}
                        </Text>
                        <Text style={aadtiStyles.cardSubtitle}>
                            {farmer.bills} saved bills
                        </Text>
                    </View>
                ))}
            </ScrollView>

            <AadtiBottomNav
                navigation={navigation}
                active=""
                bottomInset={insets.bottom}
            />
        </View>
    );
}