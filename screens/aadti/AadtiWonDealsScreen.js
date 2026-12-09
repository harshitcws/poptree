import {
    useEffect,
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

export default function AadtiWonDealsScreen({
    navigation,
}) {
    const insets = useSafeAreaInsets();
    const [bills, setBills] = useState([]);

    useEffect(() => {
        return subscribeToAadtiBills(
            setBills,
            (error) =>
                Alert.alert(
                    "Could not load billing pipeline",
                    getFirebaseErrorMessage(error)
                )
        );
    }, []);

    const settledBills = bills.filter(
        (bill) => bill.status === "paid"
    );
    const commission = settledBills.reduce(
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
                        label="Settled"
                        value={String(settledBills.length)}
                        icon="trophy-outline"
                    />
                    <AadtiMetricCard
                        label="Commission"
                        value={money(commission)}
                        icon="cash-outline"
                    />
                </View>

                <Text style={aadtiStyles.sectionTitle}>
                    Settled Deals
                </Text>

                {settledBills.length === 0 ? (
                    <View style={aadtiStyles.card}>
                        <Text style={aadtiStyles.cardTitle}>
                            No settled deals
                        </Text>
                        <Text style={aadtiStyles.cardSubtitle}>
                            Paid bills will appear here.
                        </Text>
                    </View>
                ) : null}

                {settledBills.map((bill) => (
                    <View
                        key={bill.id}
                        style={aadtiStyles.card}
                    >
                        <View style={aadtiStyles.cardRow}>
                            <Text style={aadtiStyles.cardTitle}>
                                {bill.item} - {bill.village}
                            </Text>
                            <AadtiStatusBadge
                                label="Settled"
                                tone="green"
                            />
                        </View>
                        <Text style={aadtiStyles.amountText}>
                            {money(bill.totalAmount)}
                        </Text>
                        <Text style={aadtiStyles.cardSubtitle}>
                            Farmer: {bill.farmerName}
                        </Text>
                        <Text style={aadtiStyles.cardSubtitle}>
                            Commission: {money(bill.commission)}
                        </Text>
                    </View>
                ))}

                <TouchableOpacity
                    style={aadtiStyles.ghostButton}
                    onPress={() =>
                        navigation.navigate("Bills")
                    }
                >
                    <Ionicons
                        name="receipt-outline"
                        size={18}
                        color="#166534"
                    />
                    <Text style={aadtiStyles.ghostButtonText}>
                        Open billing
                    </Text>
                </TouchableOpacity>
            </ScrollView>

            <AadtiBottomNav
                navigation={navigation}
                active="Market"
                bottomInset={insets.bottom}
            />
        </View>
    );
}