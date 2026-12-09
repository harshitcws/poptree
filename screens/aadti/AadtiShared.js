import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import {
    logoutAndRedirectToRoleSelection,
} from "../../utils/userRoleSession";

export const aadtiColors = {
    background: "#f5f5f5",
    primary: "#166534",
    primaryDark: "#14532d",
    accent: "#f7c948",
    text: "#111",
    muted: "#666",
    border: "#e5e7eb",
    card: "#fff",
    danger: "#dc2626",
    softGreen: "#dcfce7",
};

export function AadtiHeader({
    navigation,
    title,
    subtitle,
    backTo = "AadtiHome",
}) {
    return (
        <View style={aadtiStyles.headerCard}>
            <TouchableOpacity
                style={aadtiStyles.headerIconButton}
                onPress={() =>
                    navigation.canGoBack()
                        ? navigation.goBack()
                        : navigation.navigate(backTo)
                }
            >
                <Ionicons
                    name="chevron-back"
                    size={24}
                    color={aadtiColors.primary}
                />
            </TouchableOpacity>

            <View style={aadtiStyles.headerTextWrap}>
                <Text style={aadtiStyles.headerSubtitle}>
                    {subtitle}
                </Text>

                <Text style={aadtiStyles.headerTitle}>
                    {title}
                </Text>
            </View>

            <TouchableOpacity
                style={aadtiStyles.headerIconButton}
                onPress={() =>
                    logoutAndRedirectToRoleSelection(
                        navigation
                    )
                }
            >
                <Ionicons
                    name="log-out-outline"
                    size={24}
                    color={aadtiColors.primary}
                />
            </TouchableOpacity>
        </View>
    );
}

const bottomItems = [
    {
        key: "AadtiHome",
        label: "Home",
        route: "AadtiHome",
        icon: "home-outline",
        activeIcon: "home",
    },
    {
        key: "Bills",
        label: "Billing",
        route: "Bills",
        icon: "receipt-outline",
        activeIcon: "receipt",
    },
    {
        key: "Market",
        label: "Market",
        route: "Market",
        icon: "storefront-outline",
        activeIcon: "storefront",
    },
    {
        key: "Reports",
        label: "Reports",
        route: "Reports",
        icon: "document-text-outline",
        activeIcon: "document-text",
    },
    {
        key: "AadtiProfile",
        label: "Profile",
        route: "AadtiProfile",
        icon: "person-outline",
        activeIcon: "person",
    },
];

export function AadtiBottomNav({
    navigation,
    active,
    bottomInset = 0,
}) {
    return (
        <View
            style={[
                aadtiStyles.bottomNav,
                {
                    paddingBottom: Math.max(bottomInset, 12),
                },
            ]}
        >
            {bottomItems.map((item) => {
                const isActive = active === item.key;

                return (
                    <TouchableOpacity
                        key={item.key}
                        style={aadtiStyles.navItem}
                        onPress={() =>
                            navigation.navigate(item.route)
                        }
                    >
                        <Ionicons
                            name={
                                isActive
                                    ? item.activeIcon
                                    : item.icon
                            }
                            size={23}
                            color={
                                isActive
                                    ? aadtiColors.primary
                                    : "#777"
                            }
                        />

                        <Text
                            style={
                                isActive
                                    ? aadtiStyles.activeNavText
                                    : aadtiStyles.navText
                            }
                        >
                            {item.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

export function AadtiMetricCard({
    label,
    value,
    icon,
}) {
    return (
        <View style={aadtiStyles.metricCard}>
            <View>
                <Text style={aadtiStyles.metricLabel}>
                    {label}
                </Text>

                <Text style={aadtiStyles.metricValue}>
                    {value}
                </Text>
            </View>

            <View style={aadtiStyles.metricIconCircle}>
                <Ionicons
                    name={icon}
                    size={21}
                    color="#444"
                />
            </View>
        </View>
    );
}

export function AadtiStatusBadge({
    label,
    tone = "green",
}) {
    const isDanger = tone === "red";
    const isWarning = tone === "yellow";

    return (
        <View
            style={[
                aadtiStyles.badge,
                isDanger && aadtiStyles.badgeRed,
                isWarning && aadtiStyles.badgeYellow,
            ]}
        >
            <Text
                style={[
                    aadtiStyles.badgeText,
                    isDanger && aadtiStyles.badgeTextRed,
                    isWarning && aadtiStyles.badgeTextYellow,
                ]}
            >
                {label}
            </Text>
        </View>
    );
}

export const aadtiStyles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: aadtiColors.background,
        paddingTop: 20,
    },

    scrollContent: {
        paddingTop: 25,
        paddingHorizontal: 20,
    },

    headerCard: {
        backgroundColor: aadtiColors.card,
        paddingVertical: 18,
        paddingHorizontal: 18,
        borderRadius: 24,
        flexDirection: "row",
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 3,
        },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 5,
    },

    headerIconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "#f0fdf4",
        alignItems: "center",
        justifyContent: "center",
    },

    headerTextWrap: {
        flex: 1,
        marginHorizontal: 14,
    },

    headerSubtitle: {
        color: aadtiColors.muted,
        fontSize: 13,
        fontWeight: "500",
    },

    headerTitle: {
        color: aadtiColors.text,
        fontSize: 22,
        fontWeight: "bold",
        marginTop: 2,
    },

    sectionTitle: {
        fontSize: 22,
        fontWeight: "bold",
        color: aadtiColors.text,
        marginTop: 24,
        marginBottom: 14,
    },

    card: {
        backgroundColor: aadtiColors.card,
        borderRadius: 18,
        padding: 18,
        marginBottom: 14,
        borderWidth: 1,
        borderColor: "#eee",
    },

    cardRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    cardTitle: {
        color: aadtiColors.text,
        fontSize: 18,
        fontWeight: "700",
    },

    cardSubtitle: {
        color: aadtiColors.muted,
        marginTop: 6,
        lineHeight: 20,
    },

    amountText: {
        color: aadtiColors.primary,
        fontSize: 24,
        fontWeight: "bold",
        marginTop: 10,
    },

    metricGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        marginTop: 20,
    },

    metricCard: {
        width: "48%",
        backgroundColor: aadtiColors.card,
        borderRadius: 18,
        padding: 16,
        marginBottom: 12,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#eee",
    },

    metricLabel: {
        color: "#555",
        fontSize: 13,
    },

    metricValue: {
        color: aadtiColors.text,
        fontSize: 24,
        fontWeight: "700",
        marginTop: 7,
    },

    metricIconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: "#ddd",
        alignItems: "center",
        justifyContent: "center",
    },

    primaryButton: {
        backgroundColor: aadtiColors.primary,
        borderRadius: 15,
        paddingVertical: 15,
        paddingHorizontal: 18,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
    },

    primaryButtonText: {
        color: "#fff",
        fontWeight: "700",
        fontSize: 15,
        marginLeft: 8,
    },

    ghostButton: {
        backgroundColor: "#f0fdf4",
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 14,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
    },

    ghostButtonText: {
        color: aadtiColors.primary,
        fontWeight: "700",
        marginLeft: 6,
    },

    badge: {
        backgroundColor: aadtiColors.softGreen,
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 999,
    },

    badgeRed: {
        backgroundColor: "#fee2e2",
    },

    badgeYellow: {
        backgroundColor: "#fef3c7",
    },

    badgeText: {
        color: aadtiColors.primaryDark,
        fontSize: 12,
        fontWeight: "700",
    },

    badgeTextRed: {
        color: "#991b1b",
    },

    badgeTextYellow: {
        color: "#92400e",
    },

    bottomNav: {
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: aadtiColors.card,
        flexDirection: "row",
        justifyContent: "space-around",
        alignItems: "center",
        paddingTop: 12,
        minHeight: 75,
        borderTopLeftRadius: 25,
        borderTopRightRadius: 25,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: -2,
        },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 12,
    },

    navItem: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 8,
    },

    activeNavText: {
        color: aadtiColors.primary,
        fontWeight: "700",
        marginTop: 4,
        fontSize: 12,
    },

    navText: {
        marginTop: 4,
        color: "#777",
        fontSize: 12,
        fontWeight: "500",
    },
});
