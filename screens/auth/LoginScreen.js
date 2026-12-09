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
  const selectedRole = route?.params?.selectedRole;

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
      navigation.navigate("RoleSelection");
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
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "#f5f5f5" }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
    <ScrollView style={{ flex: 1, backgroundColor: "#f5f5f5" }} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Image
        source={require("../../assets/images/PopTree_logo.png")}
        style={styles.logo}
        resizeMode="contain"
      />

      {selectedRole ? (
        <Text style={styles.roleLabel}>
          Continue as {selectedRole}
        </Text>
      ) : null}

      <Text style={styles.label}>
        Mobile Number
      </Text>

      <View style={styles.phoneInputRow}>
        <Text style={styles.countryCode}>
          +91
        </Text>
        <View style={styles.phoneDivider} />
        <TextInput
          accessibilityLabel="Mobile number"
          placeholder="10-digit mobile number"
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

      <Text style={styles.helperText}>
        {mobile === "9999999999" ? "Demo access uses the code below. No SMS will be sent." : "We will send a one-time verification code by SMS."}
      </Text>

      <TouchableOpacity
        accessibilityRole="button"
        style={styles.button}
        onPress={sendOtp}
        activeOpacity={0.82}
        disabled={isSending}
      >
        {isSending ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>
          {mobile === "9999999999" ? "Continue with demo" : "Send OTP"}
        </Text>}
      </TouchableOpacity>
      <DemoCredentials onUse={isSending ? undefined : () => setMobile("9999999999")} />
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 32,
  },
  logo: {
    width: "100%",
    height: 150,
    marginBottom: 18,
  },
  roleLabel: {
    color: "#14532d",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 24,
    textAlign: "center",
  },
  label: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 10,
    color: "#111827",
  },
  phoneInputRow: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#d1d5db",
    paddingHorizontal: 16,
  },
  countryCode: {
    color: "#111827",
    fontSize: 17,
    fontWeight: "700",
  },
  phoneDivider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: "#e5e7eb",
    marginHorizontal: 14,
  },
  phoneInput: {
    flex: 1,
    minHeight: 56,
    color: "#111827",
    fontSize: 17,
  },
  helperText: {
    color: "#6b7280",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
    marginBottom: 24,
  },
  button: {
    minHeight: 58,
    backgroundColor: "#14532d",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },
});


