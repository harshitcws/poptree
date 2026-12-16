import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const steps = ["Details", "Location", "Media", "Review"];

export default function PlantFlowProgress({ current }) {
  return (
    <View style={styles.card} accessibilityLabel={`Step ${current} of ${steps.length}: ${steps[current - 1]}`}>
      <View style={styles.header}>
        <Text style={styles.title}>Add plant listing</Text>
        <Text style={styles.count}>Step {current} of {steps.length}</Text>
      </View>
      <View style={styles.track}>
        {steps.map((label, index) => {
          const step = index + 1;
          const completed = step < current;
          const active = step === current;
          return (
            <View key={label} style={styles.segment}>
              {step > 1 ? <View style={[styles.line, styles.leftLine, step <= current && styles.lineActive]} /> : null}
              {step < steps.length ? <View style={[styles.line, styles.rightLine, step < current && styles.lineActive]} /> : null}
              <View style={[styles.circle, (completed || active) && styles.circleActive]}>
                {completed ? <Ionicons name="checkmark" size={17} color="#fff" /> :
                  <Text style={[styles.number, active && styles.numberActive]}>{step}</Text>}
              </View>
              <Text style={[styles.label, (completed || active) && styles.labelActive]}>{label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fcfffb", borderColor: "#d7e8d7", borderWidth: 1, borderRadius: 20, padding: 16, marginBottom: 18 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 15 },
  title: { color: "#172b1d", fontSize: 17, fontWeight: "800" },
  count: { color: "#166534", fontSize: 12, fontWeight: "700", backgroundColor: "#e5f4e6", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  track: { flexDirection: "row" },
  segment: { flex: 1, alignItems: "center" },
  line: { position: "absolute", top: 14, height: 3, backgroundColor: "#dce5dc" },
  leftLine: { left: 0, right: "50%" },
  rightLine: { left: "50%", right: 0 },
  lineActive: { backgroundColor: "#66a876" },
  circle: { width: 30, height: 30, borderRadius: 15, backgroundColor: "#e7eee7", alignItems: "center", justifyContent: "center" },
  circleActive: { backgroundColor: "#166534" },
  number: { color: "#647468", fontSize: 13, fontWeight: "700" },
  numberActive: { color: "#fff" },
  label: { color: "#647468", fontSize: 11, fontWeight: "600", marginTop: 6 },
  labelActive: { color: "#166534", fontWeight: "800" },
});
