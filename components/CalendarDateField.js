import React, { useState } from "react";
import { Keyboard, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function parseCalendarDate(value) {
  const match = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/.exec(value || "");
  if (!match) return null;
  const month = months.findIndex((name) => name.toLowerCase() === match[2].toLowerCase());
  if (month < 0) return null;
  const date = new Date(Number(match[3]), month, Number(match[1]));
  return date.getFullYear() === Number(match[3]) && date.getMonth() === month && date.getDate() === Number(match[1]) ? date : null;
}

function formatDate(date) {
  return `${String(date.getDate()).padStart(2, "0")} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export default function CalendarDateField({ label, value, onChange, minimumDate }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date());
  const selected = parseCalendarDate(value);
  const minimum = parseCalendarDate(minimumDate);
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const offset = new Date(year, monthIndex, 1).getDay();
  const days = new Date(year, monthIndex + 1, 0).getDate();

  const show = () => {
    Keyboard.dismiss();
    const date = selected || minimum || new Date();
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setOpen(true);
  };
  const select = (day) => {
    const date = new Date(year, monthIndex, day);
    if (minimum && date < minimum) return;
    onChange(formatDate(date));
    setOpen(false);
  };

  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${label}, ${value || "Select date"}`} style={styles.field} onPress={show}>
        <Text style={[styles.value, !value && styles.placeholder]}>{value || "Select date"}</Text>
        <Ionicons name="calendar-outline" size={21} color="#166534" />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Close calendar" />
          <View style={styles.calendar}>
            <Text style={styles.title}>{label}</Text>
            <View style={styles.monthRow}>
              <TouchableOpacity accessibilityLabel="Previous month" style={styles.arrow} onPress={() => setMonth(new Date(year, monthIndex - 1, 1))}>
                <Ionicons name="chevron-back" size={20} color="#166534" />
              </TouchableOpacity>
              <Text style={styles.monthTitle}>{months[monthIndex]} {year}</Text>
              <TouchableOpacity accessibilityLabel="Next month" style={styles.arrow} onPress={() => setMonth(new Date(year, monthIndex + 1, 1))}>
                <Ionicons name="chevron-forward" size={20} color="#166534" />
              </TouchableOpacity>
            </View>
            <View style={styles.grid}>
              {weekdays.map((day) => <Text key={day} style={styles.weekday}>{day}</Text>)}
              {Array.from({ length: offset }, (_, i) => <View key={`empty-${i}`} style={styles.cell} />)}
              {Array.from({ length: days }, (_, i) => {
                const date = new Date(year, monthIndex, i + 1);
                const disabled = Boolean(minimum && date < minimum);
                const active = Boolean(selected && date.getTime() === selected.getTime());
                return (
                  <TouchableOpacity key={i} accessibilityRole="button" accessibilityLabel={formatDate(date)}
                    accessibilityState={{ selected: active, disabled }} disabled={disabled} onPress={() => select(i + 1)} style={styles.cell}>
                    <View style={[styles.day, active && styles.activeDay]}>
                      <Text style={[styles.dayText, active && styles.activeText, disabled && styles.disabledText]}>{i + 1}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.actions}>
              {value ? <TouchableOpacity onPress={() => { onChange(""); setOpen(false); }}><Text style={styles.actionText}>Clear</Text></TouchableOpacity> : null}
              <TouchableOpacity onPress={() => setOpen(false)}><Text style={styles.actionText}>Cancel</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontWeight: "700", color: "#172b1d", marginBottom: 8, marginTop: 12 },
  field: { minHeight: 54, paddingHorizontal: 15, borderRadius: 12, borderWidth: 1, borderColor: "#cce1ce", backgroundColor: "#fcfffb", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  value: { color: "#172b1d", fontSize: 15, fontWeight: "600" },
  placeholder: { color: "#758378", fontWeight: "400" },
  overlay: { flex: 1, backgroundColor: "rgba(16, 40, 23, 0.45)", justifyContent: "center", alignItems: "center", padding: 20 },
  calendar: { width: "100%", maxWidth: 390, backgroundColor: "#fcfffb", borderRadius: 22, padding: 18, elevation: 8 },
  title: { fontSize: 18, fontWeight: "800", color: "#172b1d", marginBottom: 12 },
  monthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  monthTitle: { color: "#166534", fontSize: 17, fontWeight: "700" },
  arrow: { width: 42, height: 42, alignItems: "center", justifyContent: "center", backgroundColor: "#e8f5e9", borderRadius: 13 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  weekday: { width: "14.2857%", textAlign: "center", color: "#647468", fontWeight: "700", fontSize: 12, paddingVertical: 8 },
  cell: { width: "14.2857%", height: 40, alignItems: "center", justifyContent: "center" },
  day: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  activeDay: { backgroundColor: "#166534" },
  dayText: { color: "#233b2a", fontSize: 14, fontWeight: "600" },
  activeText: { color: "#fff" },
  disabledText: { color: "#bbc7bd" },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 22, marginTop: 14 },
  actionText: { color: "#166534", fontWeight: "700", paddingVertical: 8 },
});
