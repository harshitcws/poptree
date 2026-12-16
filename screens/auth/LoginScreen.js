import LoginRolePicker from "../../components/LoginRolePicker";
import BotanicalSurface from "../../components/BotanicalSurface";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";

import {
  Alert,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  clearPendingPhoneConfirmation,
  getFirebaseErrorMessage,
  normalizeIndianPhoneNumber,
  requestPhoneOtp,
} from "../../utils/firebaseAuth";
import DemoCredentials from "../../components/DemoCredentials";
import { isDemoPhone, requestDemoOtp } from "../../utils/demoSession";
import { clearAuthSession } from "../../utils/userRoleSession";
import { clearCapturedSmsOtp, startSmsOtpAutofill } from "../../utils/smsOtpAutofill";

export default function LoginScreen({
  navigation,
  route,
}) {
  const [mobile, setMobile] = useState("");
  const [isSending, setIsSending] = useState(false);
  const busy = useRef(false);
  const active = useRef(true);
  const handedOff = useRef(false);
  const [selectedRole, setSelectedRole] = useState(route?.params?.selectedRole || "");

  useEffect(() => {
    active.current = true;
    const focus = navigation.addListener("focus", () => {
      active.current = true;
      handedOff.current = false;
      busy.current = false;
      setIsSending(false);
    });
    const blur = navigation.addListener("blur", () => {
      active.current = false;
      if (!handedOff.current) clearPendingPhoneConfirmation();
    });
    return () => {
      active.current = false;
      focus();
      blur();
      if (!handedOff.current) clearPendingPhoneConfirmation();
    };
  }, [navigation]);

  const sendOtp = async () => {
    if (busy.current || !active.current) return;
    if (!selectedRole) {
      Alert.alert(
        "Select a role",
        "Choose your user role before logging in."
      );
      return;
    }

    try {
      const phoneNumber = normalizeIndianPhoneNumber(mobile);
      busy.current = true;
      setIsSending(true);
      if (isDemoPhone(phoneNumber)) {
        await clearAuthSession();
        if (!active.current) return;
        requestDemoOtp(phoneNumber);
        handedOff.current = true;
        navigation.navigate("Otp", { phoneNumber, selectedRole, demo: true });
        return;
      }
      clearCapturedSmsOtp();
      // Start the hash-matched SMS Retriever before requesting OTP so fast delivery is not missed.
      await startSmsOtpAutofill();
      await requestPhoneOtp(phoneNumber);
      if (!active.current) return;
      handedOff.current = true;

      navigation.navigate("Otp", {
        phoneNumber,
        selectedRole,

      });
    } catch (error) {
      if (active.current && error.code !== "auth/request-cancelled") Alert.alert(
        "Could not send OTP",
        getFirebaseErrorMessage(error)
      );
    } finally {
      busy.current = false;
      if (active.current) setIsSending(false);
    }
  };

  const handleMobileChange = (value) => {
    const digits = value.replace(/\D/g, "");
    const nationalNumber =
      digits.length > 10 && digits.startsWith("91")
        ? digits.slice(2)
        : digits;

    setMobile(nationalNumber.slice(0, 10));
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "transparent" }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
    <ScrollView style={{ flex: 1, backgroundColor: "transparent" }} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={styles.welcomeCard}>
        <View style={styles.logoWrap}>
          <Image
            source={require("../../assets/images/PopTree_logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <View style={styles.welcomeCopy}>
          <Text style={styles.welcomeEyebrow}>Welcome to</Text>
          <Text style={styles.brandName}>PopTree</Text>
          <Text style={styles.welcomeHint}>Buy & sell poplar trees</Text>
        </View>
      </View>

      <LoginRolePicker value={selectedRole} onChange={setSelectedRole} disabled={isSending} />

      <View style={styles.formCard}>
        <View style={styles.formHeading}>
          <View style={styles.phoneIcon}>
            <Ionicons name="phone-portrait-outline" size={19} color="#166534" />
          </View>
          <View style={styles.formHeadingCopy}>
            <Text style={styles.label}>Mobile number</Text>
            <Text style={styles.formHint}>We’ll send a one-time code by SMS</Text>
          </View>
        </View>

        <View style={styles.phoneInputRow}>
          <Text style={styles.countryCode}>+91</Text>
          <View style={styles.phoneDivider} />
          <TextInput
            accessibilityLabel="Mobile number"
            placeholder="10-digit mobile number"
            placeholderTextColor="#8b958f"
            keyboardType="number-pad"
            textContentType="telephoneNumber"
            style={styles.phoneInput}
            value={mobile}
            editable={!isSending}
            onChangeText={handleMobileChange}
            returnKeyType="done"
            onSubmitEditing={sendOtp}
          />
        </View>

        {mobile === "9999999999" ? <Text style={styles.helperText}>Demo access uses the code below. No SMS will be sent.</Text> : null}

        <TouchableOpacity
          accessibilityRole="button"
          style={[styles.button, isSending && styles.buttonDisabled]}
          onPress={sendOtp}
          activeOpacity={0.82}
          disabled={isSending}
        >
          <BotanicalSurface style={styles.buttonSurface}>
            {isSending ? <ActivityIndicator color="#fff" /> : <View style={styles.buttonContent}>
              <Text style={styles.buttonText}>{mobile === "9999999999" ? "Continue with demo" : "Send OTP"}</Text>
              <Ionicons name="arrow-forward" size={19} color="#fff" />
            </View>}
          </BotanicalSurface>
        </TouchableOpacity>
      </View>
      <DemoCredentials onUse={isSending ? undefined : () => setMobile("9999999999")} />
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "transparent",
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 28,
  },
  welcomeCard: {
    minHeight: 112,
    backgroundColor: "#fcfffb",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#dcebdc",
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    elevation: 2,
  },
  logoWrap: {
    width: 78,
    height: 78,
    borderRadius: 18,
    backgroundColor: "#f0f8ef",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  logo: { width: 70, height: 70 },
  welcomeCopy: { flex: 1 },
  welcomeEyebrow: { color: "#637568", fontSize: 13, fontWeight: "600" },
  brandName: { color: "#15271b", fontSize: 25, fontWeight: "800", marginTop: 1 },
  welcomeHint: { color: "#176638", fontSize: 12, fontWeight: "600", marginTop: 2 },
  formCard: {
    backgroundColor: "#fcfffb",
    borderWidth: 1,
    borderColor: "#dcebdc",
    borderRadius: 22,
    padding: 16,
    marginTop: 2,
    elevation: 2,
  },
  formHeading: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  phoneIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#e8f5e9",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },
  formHeadingCopy: { flex: 1 },
  formHint: { color: "#718078", fontSize: 12, marginTop: 2 },
  buttonSurface: { minHeight: 54, width: "100%", borderRadius: 14, alignItems: "center", justifyContent: "center" },
  buttonContent: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  buttonDisabled: { opacity: 0.72 },
  helperText: {
    color: "#6b7280",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 10,
    marginBottom: 12,
  },
  label: {
    fontSize: 15,
    fontWeight: "800",
    color: "#17251b",
  },
  phoneInputRow: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fcfffb",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#c9dfcb",
    paddingHorizontal: 14,
  },
  countryCode: {
    color: "#111827",
    fontSize: 15,
    fontWeight: "700",
  },
  phoneDivider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: "#e5e7eb",
    marginHorizontal: 12,
  },
  phoneInput: {
    flex: 1,
    minHeight: 56,
    color: "#111827",
    fontSize: 15,
  },
  button: {
    minHeight: 54,
    backgroundColor: "#14532d",
    borderRadius: 14,
    overflow: "hidden",
    alignItems: "stretch",
    marginTop: 16,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },
});


