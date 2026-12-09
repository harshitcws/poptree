import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { accountRequest } from "../utils/accountDeletionApi";
import { createDeletionIdentity } from "../utils/accountIdentity";
import { getFirebaseErrorMessage } from "../utils/firebaseAuth";
import { clearAuthSession } from "../utils/userRoleSession";
import { getDemoSession } from "../utils/demoSession";
import DeletionRecaptcha from "../components/DeletionRecaptcha";

export default function AccountDeletionScreen({ navigation }) {
  const [policy, setPolicy] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [checked, setChecked] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [retry, setRetry] = useState(0);
  const lock = useRef(false);
  const alive = useRef(true);
  const identity = useRef(null);
  if (!identity.current) identity.current = createDeletionIdentity();

  useEffect(() => {
    alive.current = true;
    const controller = new AbortController();
    setLoading(true); setError("");
    accountRequest("/policy", { signal: controller.signal }).then((data) => {
      if (alive.current) setPolicy(data);
    }).catch((err) => { if (alive.current) setError(err.message); })
      .finally(() => { if (alive.current) setLoading(false); });
    return () => { alive.current = false; controller.abort(); identity.current.clear(); };
  }, [retry]);

  useEffect(() => {
    if (Platform.OS === "web") document.title = "Delete your PopTree account | PopTree";
  }, []);

  const run = async (task) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try { await task(); } catch (err) { if (alive.current) setError(getFirebaseErrorMessage(err)); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  };
  const send = () => run(async () => {
    if (getDemoSession()) throw new Error("Demo access cannot delete an account. Log out of demo mode and sign in with your own phone number.");
    const result = await identity.current.send(phone);
    if (alive.current) { setSent(true); setVerified(Boolean(result?.user)); }
  });
  const submit = () => run(async () => {
    if (!checked) throw new Error("Confirm that you understand the deletion details before continuing.");
    const token = await identity.current.verify(code);
    if (!alive.current) return;
    const result = await accountRequest("/requests", { token, body: { confirmation: "DELETE", policyVersion: policy.version } });
    if (!alive.current) return;
    setReceipt(result);
    identity.current.clear();
    await clearAuthSession();
  });
  const status = () => run(async () => {
    const result = await accountRequest(`/status/${encodeURIComponent(receipt.requestId)}`, { receipt: receipt.receipt });
    if (alive.current) setReceipt((old) => ({ ...old, ...result }));
  });
  const button = (label, onPress, disabled = false, danger = false) => <TouchableOpacity
    accessibilityRole="button" onPress={onPress} disabled={disabled || busy}
    style={[styles.button, danger && styles.danger, (disabled || busy) && styles.disabled]}>
    {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{label}</Text>}
  </TouchableOpacity>;

  return <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : "height"}><ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <View style={styles.brand}><Image source={require("../assets/images/PopTree_logo.png")} style={styles.logo} resizeMode="contain" />
      <Text style={styles.brandName}>PopTree</Text>
      {Platform.OS === "web" ? <Text accessibilityRole="link" onPress={() => Linking.openURL("/")} style={styles.home}>Home</Text> : null}
    </View>
    <Text accessibilityRole="header" style={styles.heading}>Delete your account</Text>
    <Text style={styles.body}>Request deletion of your PopTree account and its associated personal data. You can read this page without logging in. A fresh phone verification is required to submit a request.</Text>
    <Text style={styles.section}>What happens to your data</Text>
    <Text style={styles.body}>Your Firebase sign-in account, user profile, personal listings, and photos/videos uploaded through PopTree are removed. Pending bids and bookings are closed where applicable. Shared orders, completed deals, invoices and delivery records are handled separately so another user's business records are not deleted.</Text>
    <Text style={styles.section}>Retention and confirmation</Text>
    {loading ? <ActivityIndicator color="#14532d" accessibilityLabel="Loading deletion policy" /> : policy ? <>
      <Text style={styles.body}>Account removal is normally processed within {policy.processingDays} days. Necessary business records may be retained in restricted storage for {policy.businessRetentionDays} days; direct identifiers are removed from shared app views. Deletion request receipts are retained for {policy.receiptRetentionDays} days.</Text>
      <Text style={styles.body}>Backups expire within {policy.backupRetentionDays} days under the published backup policy. Records subject to a documented legal hold are restricted until the hold ends. Contact support for information about a hold affecting your account.</Text>
      <Text style={styles.body}>Support: <Text accessibilityRole="link" style={styles.link} onPress={() => Linking.openURL(`mailto:${policy.supportEmail}`)}>{policy.supportEmail}</Text></Text>
    </> : <>
      <Text style={styles.body}>The account-deletion service and approved retention details are currently unavailable. No request has been submitted. Please try again later.</Text>
      {button("Retry connection", () => setRetry((value) => value + 1))}
    </>}
    {error ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
    {receipt ? <View style={styles.form}>
      <Ionicons name="checkmark-circle-outline" size={32} color="#14532d" />
      <Text style={styles.section}>{receipt.status === "complete" ? "Account deletion completed" : "Deletion request received"}</Text>
      <Text selectable style={styles.body}>Reference: {receipt.requestId}</Text>
      <Text style={styles.body}>Status: {receipt.status}. {receipt.status !== "complete" ? "This is a request confirmation, not a claim that all data has already been deleted." : "Your sign-in account and applicable personal data have been removed. The retention policy above still applies."}</Text>
      {button("Check request status", status)}
      {navigation ? <Text style={styles.home} onPress={() => navigation.reset({ index: 0, routes: [{ name: "RoleSelection" }] })}>Return to role selection</Text> : null}
    </View> : policy ? <View style={styles.form}>
      <Text style={styles.section}>Verify account ownership</Text>
      <Text style={styles.body}>Use the mobile number registered to your PopTree account. Demo credentials cannot be used here.</Text>
      <Text style={styles.label}>Mobile number (+91)</Text>
      <TextInput accessibilityLabel="Account mobile number" style={styles.input} keyboardType="phone-pad" autoComplete="tel" value={phone}
        editable={!busy && !sent} onChangeText={setPhone} placeholder="10-digit mobile number" />
      <DeletionRecaptcha />
      {!sent ? button("Send verification code", send) : <>
        {verified ? <Text style={styles.body}>Your phone was verified securely by Firebase. Review the details and confirm below.</Text> : <>
        <Text style={styles.label}>6-digit verification code</Text>
        <TextInput accessibilityLabel="Deletion verification code" style={styles.input} keyboardType="number-pad" autoComplete="sms-otp" maxLength={6}
          value={code} onChangeText={(value) => setCode(value.replace(/\D/g, ""))} editable={!busy} />
        </>}
        <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => setChecked(!checked)} disabled={busy} style={styles.consent}>
          <Ionicons name={checked ? "checkbox" : "square-outline"} size={24} color="#14532d" />
          <Text style={[styles.body, { flex: 1 }]}>I understand that account deletion is permanent and the retention policy above applies. I want to delete my account.</Text>
        </TouchableOpacity>
        {button("Confirm account deletion", submit, !checked || (!verified && code.length !== 6), true)}
        <Text accessibilityRole="button" style={styles.home} onPress={() => { if (!busy) { identity.current.clear(); setSent(false); setVerified(false); setCode(""); } }}>Start verification again</Text>
      </>}
    </View> : null}
  </ScrollView></KeyboardAvoidingView>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f5f5f5" },
  content: { width: "100%", maxWidth: 800, alignSelf: "center", padding: 24, paddingBottom: 60 },
  brand: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 28 },
  logo: { width: 66, height: 62 }, brandName: { fontSize: 24, fontWeight: "800", color: "#14532d", flex: 1 },
  heading: { fontSize: 28, fontWeight: "800", color: "#111827", marginBottom: 16 },
  section: { fontSize: 20, fontWeight: "700", color: "#111827", marginTop: 20, marginBottom: 12 },
  body: { color: "#374151", fontSize: 15, lineHeight: 24, marginBottom: 12 },
  link: { color: "#14532d", textDecorationLine: "underline" }, home: { color: "#14532d", fontWeight: "700", paddingVertical: 14 },
  form: { borderTopWidth: 1, borderTopColor: "#d1d5db", marginTop: 16, paddingTop: 12 },
  label: { color: "#111827", fontWeight: "700", marginBottom: 8 },
  input: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#9ca3af", borderRadius: 8, minHeight: 52, padding: 14, marginBottom: 16, fontSize: 17, color: "#111827" },
  button: { borderRadius: 8, backgroundColor: "#14532d", minHeight: 52, alignItems: "center", justifyContent: "center", padding: 14, marginTop: 12 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700", textAlign: "center" },
  danger: { backgroundColor: "#b91c1c" }, disabled: { opacity: 0.55 },
  error: { color: "#b91c1c", fontSize: 15, lineHeight: 22, marginTop: 16 },
  consent: { flexDirection: "row", gap: 12, alignItems: "flex-start", marginTop: 12 },
});
