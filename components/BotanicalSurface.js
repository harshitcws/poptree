import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Stop, Path, G } from "react-native-svg";

// Decorative artwork stays behind the content and never intercepts touches.
export default function BotanicalSurface({ children, style, light = false }) {
  return (
    <View style={[styles.surface, light && styles.light, style]}>
      <BotanicalArtwork light={light} />
      {children}
    </View>
  );
}

export function BotanicalArtwork({ light = false }) {
  return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 360 150" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="base" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={light ? "#ffffff" : "#20a341"} />
              <Stop offset="1" stopColor={light ? "#e4f5e5" : "#07582d"} />
            </LinearGradient>
          </Defs>
          <Path d="M0 0H360V150H0Z" fill="url(#base)" />
          <Path d="M160 0 Q252 56 360 3 L360 0Z" fill={light ? "#d7edcf" : "#7bd84a"} opacity="0.42" />
          <Path d="M213 0 Q293 42 360 14 L360 0Z" fill={light ? "#f1f9ed" : "#b4ef66"} opacity="0.25" />
          <G fill={light ? "#8ec67f" : "#a5e756"} opacity={light ? 0.35 : 0.45}>
            <Path d="M330 150 Q309 132 305 108 Q330 111 339 141Z" />
            <Path d="M338 143 Q331 112 352 91 Q359 119 338 143Z" />
            <Path d="M318 150 Q294 148 281 128 Q304 127 322 146Z" />
            <Path d="M344 150 Q344 131 360 119 V150Z" />
          </G>
        </Svg>
      </View>
  );
}

const styles = StyleSheet.create({
  surface: { overflow: "hidden", backgroundColor: "#087335" },
  light: { backgroundColor: "#edf8ed" },
});
