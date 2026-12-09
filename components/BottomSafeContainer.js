import React from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function BottomSafeContainer({
    children,
    style,
}) {

    const insets = useSafeAreaInsets();

    return (
        <View
            style={[
                style,
                {
                    paddingBottom: Math.max(
                        insets.bottom,
                        12
                    ),
                },
            ]}
        >
            {children}
        </View>
    );
}