import React from "react";
import { StyleSheet, Text, View } from "react-native";

export default function HelpAboutCard() {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Help & About</Text>

      <Text style={styles.sectionTitle}>Help</Text>
      <Text style={styles.body}>
        Use your Home dashboard and navigation bar to find role-specific tools.
        Open Profile to manage your account and preferences.
      </Text>

      <View style={styles.divider} />

      <Text style={styles.sectionTitle}>About PopTree</Text>
      <Text style={styles.body}>
        PopTree connects farmers, contractors, and nurseries through a shared
        digital marketplace for listings, discovery, bidding, bookings, and
        role-specific management.
      </Text>

      <View style={styles.detail}>
        <Text style={styles.label}>Vision</Text>
        <Text style={styles.body}>
          Make timber and nursery trade more transparent, structured, and
          accessible across the ecosystem.
        </Text>
      </View>

      <View style={styles.detail}>
        <Text style={styles.label}>Mission</Text>
        <Text style={styles.body}>
          Give farmers, contractors, and nurseries practical tools for daily
          marketplace operations.
        </Text>
      </View>

      <View style={styles.detail}>
        <Text style={styles.label}>The challenge</Text>
        <Text style={styles.body}>
          Timber workflows can be fragmented across calls, manual notes,
          unstructured pricing, and disconnected participants.
        </Text>
      </View>

      <View style={styles.detail}>
        <Text style={styles.label}>The solution</Text>
        <Text style={styles.body}>
          PopTree brings listings, discovery, bidding, bookings, market rates,
          profiles, and role-specific management into one digital workflow.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    marginTop: 14,
    marginBottom: 24,
    padding: 20,
    borderRadius: 20,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e7eee9",
    shadowColor: "#10251a",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  title: {
    color: "#14251b",
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 18,
  },
  sectionTitle: {
    color: "#166534",
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 6,
  },
  body: {
    color: "#59645d",
    fontSize: 14,
    lineHeight: 21,
  },
  divider: {
    height: 1,
    backgroundColor: "#e8eee9",
    marginVertical: 16,
  },
  detail: {
    marginTop: 14,
  },
  label: {
    color: "#26382d",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 4,
  },
});
