import {
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
    AadtiBottomNav,
    aadtiColors,
    aadtiStyles,
} from "./AadtiShared";

export default function BillSuccessScreen({
    navigation,
}) {
    const insets = useSafeAreaInsets();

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

                <View
                    style={[
                        aadtiStyles.card,
                        {
                            alignItems: "center",
                            paddingVertical: 34,
                            marginTop: 20,
                        },
                    ]}
                >
                    <View
                        style={{
                            width: 76,
                            height: 76,
                            borderRadius: 38,
                            backgroundColor: aadtiColors.softGreen,
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <Ionicons
                            name="checkmark-circle"
                            size={46}
                            color={aadtiColors.primary}
                        />
                    </View>

                    <Text
                        style={[
                            aadtiStyles.cardTitle,
                            {
                                marginTop: 18,
                                fontSize: 24,
                            },
                        ]}
                    >
                        Bill generated successfully
                    </Text>

                    <Text
                        style={[
                            aadtiStyles.cardSubtitle,
                            {
                                textAlign: "center",
                            },
                        ]}
                    >
                        The bill has been added to your billing list and is ready for follow-up.
                    </Text>
                </View>

                <TouchableOpacity
                    style={aadtiStyles.primaryButton}
                    onPress={() => navigation.navigate("Bills")}
                >
                    <Ionicons
                        name="receipt-outline"
                        size={18}
                        color="#fff"
                    />
                    <Text style={aadtiStyles.primaryButtonText}>
                        View Bills
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[
                        aadtiStyles.ghostButton,
                        { marginTop: 12 },
                    ]}
                    onPress={() => navigation.navigate("CreateBill")}
                >
                    <Ionicons
                        name="add-circle-outline"
                        size={18}
                        color={aadtiColors.primary}
                    />
                    <Text style={aadtiStyles.ghostButtonText}>
                        Create Another Bill
                    </Text>
                </TouchableOpacity>
            </ScrollView>

            <AadtiBottomNav
                navigation={navigation}
                active="Bills"
                bottomInset={insets.bottom}
            />
        </View>
    );
}
