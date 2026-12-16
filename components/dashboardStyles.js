import { StyleSheet } from "react-native";

export default StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent", paddingTop: 5 },
  headerCard: {
    backgroundColor: "#fcfffb", marginHorizontal: 18, marginTop: 8, marginBottom: 2,
    paddingVertical: 16, paddingHorizontal: 17, borderRadius: 24, overflow: "hidden",
    flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#e0efdf",
    elevation: 3, shadowColor: "#245c31", shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 },
  },
  headerLogo: { width: 48, height: 48, borderRadius: 12 },
  headerAction: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#dff5e3", alignItems: "center", justifyContent: "center" },
  welcomeText: { fontSize: 13, color: "#526556", fontWeight: "500" },
  traderName: { fontSize: 23, fontWeight: "800", color: "#17251b", marginTop: 2, letterSpacing: -0.5 },
  sectionTitle: { fontSize: 21, fontWeight: "800", color: "#18251d", letterSpacing: -0.4 },
  actionsContainer: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-start", paddingHorizontal: 18, gap: 10 },
  actionCard: {
    width: "31%", flexGrow: 0, minHeight: 106, backgroundColor: "#fcfffb", borderRadius: 19,
    paddingHorizontal: 7, paddingVertical: 12, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "#dfebdd", elevation: 2,
    shadowColor: "#245c31", shadowOpacity: 0.1, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
  },
  actionText: { marginTop: 7, textAlign: "center", fontWeight: "700", color: "#203225", fontSize: 12, lineHeight: 16 },
});
