import React from "react";
import { Image, StyleSheet, View } from "react-native";
import Svg, { G, Path } from "react-native-svg";

export function BotanicalCorner() {
  return (
    <View pointerEvents="none" style={styles.corner}>
      <Svg width="100%" height="100%" viewBox="0 0 110 76">
        <G fill="#9fd793" opacity={0.48}>
          <Path d="M108 76 Q76 54 62 28 Q91 29 108 66Z" />
          <Path d="M106 70 Q91 35 108 7 Q119 39 106 70Z" />
          <Path d="M95 72 Q65 70 47 48 Q76 46 98 69Z" />
          <Path d="M70 74 Q42 73 29 60 Q54 56 77 73Z" />
        </G>
      </Svg>
    </View>
  );
}

export function LandscapeFooter() {
  return <Image accessibilityElementsHidden importantForAccessibility="no" source={require("../assets/images/poptree-landscape.jpg")} resizeMode="cover" style={styles.landscape} />;
}

const styles = StyleSheet.create({
  corner: { position: "absolute", right: -3, bottom: -4, width: 105, height: 72 },
  landscape: { width: "100%", height: 190, marginTop: "auto", borderRadius: 20 },
});
