import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Alert,
    ScrollView,
    Text,
    View,
} from "react-native";


import {
    subscribeToAadtiBills,
} from "../../utils/firestoreData";
import {
    getFirebaseErrorMessage,
} from "../../utils/firebaseAuth";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
    AadtiMetricCard,
    aadtiStyles,
} from "./AadtiShared";

const money = (value) =>
    `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function AadtiReportsScreen({
    navigation,
}) {
    const [bills, setBills] = useState([]);
    const insets = useSafeAreaInsets();

    useEffect(() => {
        return subscribeToAadtiBills(
            setBills,
            (error) =>
                Alert.alert(
                    "Could not load reports",
                    getFirebaseErrorMessage(error)
                )
        );
    }, []);

    const metrics = useMemo(() => {
        const sales = bills.reduce(
            (sum, bill) => sum + Number(bill.totalAmount || 0),
            0
        );
        const commission = bills.reduce(
            (sum, bill) => sum + Number(bill.commission || 0),
            0
        );
        const paid = bills.filter(
            (bill) => bill.status === "paid"
        );
        const dues = bills
            .filter((bill) => bill.status === "pending")
            .reduce(
                (sum, bill) =>
                    sum + Number(bill.totalAmount || 0),
                0
            );

        return {
            sales,
            commission,
            paidCount: paid.length,
            dues,
        };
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
                        label="Gross Sales"
                        value={money(metrics.sales)}
                        icon="analytics-outline"
                    />
                    <AadtiMetricCard
                        label="Commission"
                        value={money(metrics.commission)}
                        icon="trending-up-outline"
                    />
                    <AadtiMetricCard
                        label="Bills Closed"
                        value={String(metrics.paidCount)}
                        icon="checkmark-circle-outline"
                    />
                    <AadtiMetricCard
                        label="Dues"
                        value={money(metrics.dues)}
                        icon="warning-outline"
                    />
                </View>

                <View style={aadtiStyles.card}>
                    <Text style={aadtiStyles.cardTitle}>
                        Report Summary
                    </Text>
                    <Text style={aadtiStyles.cardSubtitle}>
                        These totals are calculated from your live
                        Firestore billing records.
                    </Text>
                </View>
            </ScrollView>

        </View>
    );
}
