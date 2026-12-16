import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  AppState,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  completeVerifiedLogin,
  clearPendingPhoneConfirmation,
  confirmPhoneOtp,
  getFirebaseErrorMessage,
  getPhoneOtpLength,
  getPhoneOtpState,
  subscribeToPhoneOtp,
  requestPhoneOtp,
  validateOtp,
} from "../../utils/firebaseAuth";
import {
  saveSelectedRole,
} from "../../utils/userRoleSession";
import DemoCredentials from "../../components/DemoCredentials";
import { confirmDemoOtp, isDemoEnabled, isDemoPhone, requestDemoOtp } from "../../utils/demoSession";
import { subscribeToSmsOtp } from "../../utils/smsOtpAutofill";

export default function OtpScreen({
  navigation,
  route,
}) {
  const [code, setCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [otpState, setOtpState] = useState(getPhoneOtpState);
  const [clock, setClock] = useState(Date.now);
  const [sendError, setSendError] = useState("");
  const isFinishingRef = useRef(false);
  const busy = useRef(false);
  const active = useRef(true);
  const completed = useRef(false);
  const autoAttempted = useRef(null);
  const otpInputRef = useRef(null);
  const phoneNumber = route?.params?.phoneNumber;
  const selectedRole = route?.params?.selectedRole;
  const isDemo = route?.params?.demo === true && isDemoPhone(phoneNumber) && isDemoEnabled();
  const otpLength = isDemo ? 6 : getPhoneOtpLength();
  const session = isDemo ? { canVerify: true } : otpState.phoneNumber === phoneNumber ? otpState : {};
  const verifiedUser = session.user;
  const isSendingCode = session.status === "requesting";
  const isBusy = isVerifying || isResending || isSendingCode || session.status === "verifying";
  const resendIn = Math.max(0, Math.ceil(((session.resendAvailableAt || 0) - clock) / 1000));

  useEffect(() => {
    if (!phoneNumber || !selectedRole) {
      navigation.reset({
        index: 0,
        routes: [{ name: "Login" }],
      });
    }
  }, [navigation, phoneNumber, selectedRole]);

  useEffect(() => {
    active.current = true;
    const unsubscribe = subscribeToPhoneOtp(setOtpState);
    const leave = () => {
      active.current = false;
      if (!completed.current) clearPendingPhoneConfirmation();
    };
    const remove = navigation.addListener("beforeRemove", leave);
    const blur = navigation.addListener("blur", leave);
    return () => {
      active.current = false;
      unsubscribe();
      remove();
      blur();
    };
  }, [navigation]);

  useEffect(() => {
    const tick = () => setClock(Date.now());
    const timer = setInterval(tick, 1000);
    const subscription = AppState.addEventListener("change", tick);
    return () => { clearInterval(timer); subscription.remove(); };
  }, []);

  useEffect(() => {
    if (isDemo || !session.sent || verifiedUser) return undefined;
    return subscribeToSmsOtp(setCode, otpLength);
  }, [isDemo, session.sent, verifiedUser, otpLength]);

  useEffect(() => {
    if ((!isDemo && !session.sent) || verifiedUser || isBusy) return undefined;
    const timer = setTimeout(() => otpInputRef.current?.focus(), 0);
    return () => clearTimeout(timer);
  }, [isDemo, session.sent, verifiedUser, isBusy]);

  const finishAuthentication = useCallback(async (user) => {
    if (isFinishingRef.current || !active.current || user.phoneNumber !== phoneNumber) {
      return;
    }

    isFinishingRef.current = true;
    setIsVerifying(true);

    try {
      const existingUserScreen =
        await completeVerifiedLogin(user, selectedRole);
      if (!active.current) return;

      if (!existingUserScreen) {
        completed.current = true;
        clearPendingPhoneConfirmation();
        navigation.replace("ProfileSetup", {
          phoneNumber: user.phoneNumber,
          selectedRole,

        });
        return;
      }

      const screen = await saveSelectedRole(selectedRole);
      if (!active.current) return;
      completed.current = true;
      clearPendingPhoneConfirmation();

      navigation.reset({
        index: 0,
        routes: [{ name: screen }],
      });
    } catch (error) {
      isFinishingRef.current = false;
      if (active.current) Alert.alert("Could not complete login", getFirebaseErrorMessage(error));
    } finally {
      if (active.current) setIsVerifying(false);
    }
  }, [navigation, phoneNumber, selectedRole]);

  useEffect(() => {
    if (verifiedUser && !busy.current && autoAttempted.current !== verifiedUser.uid) {
      autoAttempted.current = verifiedUser.uid;
      finishAuthentication(verifiedUser);
    }
  }, [verifiedUser, isResending, finishAuthentication]);

  const verifyOtp = async () => {
    if (busy.current || isBusy || !active.current) {
      return;
    }

    if (!verifiedUser && !session.canVerify) {
      Alert.alert(
        "Request an OTP",
        "Send a new verification code before continuing."
      );
      return;
    }
    if (!verifiedUser && !(isDemo ? /^\d{6}$/.test(code.trim()) : validateOtp(code))) {
      Alert.alert(
        "Invalid OTP",
        `Enter the complete ${otpLength}-digit verification code.`
      );
      return;
    }

    try {
      busy.current = true;
      setIsVerifying(true);
      if (isDemo) {
        const demo = confirmDemoOtp(phoneNumber, code.trim(), selectedRole);
        completed.current = true;
        navigation.reset({ index: 0, routes: [{ name: demo.screen }] });
        return;
      }
      const user = verifiedUser ||
        await confirmPhoneOtp(code.trim(), phoneNumber);
      autoAttempted.current = user.uid;
      await finishAuthentication(user);
    } catch (error) {
      if (active.current && error.code !== "auth/request-cancelled") Alert.alert(
        "Verification failed",
        getFirebaseErrorMessage(error)
      );
    } finally {
      busy.current = false;
      if (active.current) setIsVerifying(false);
    }
  };

  const resendOtp = async () => {
    if (busy.current || isBusy || verifiedUser || resendIn > 0 || !phoneNumber || !active.current) {
      return;
    }

    try {
      busy.current = true;
      setIsResending(true);
      setSendError("");
      setCode("");
      if (isDemo) {
        requestDemoOtp(phoneNumber);
        Alert.alert("Demo access", "Use 123456. No SMS was sent.");
        return;
      }
      const result = await requestPhoneOtp(phoneNumber, { forceResend: true });
      if (!active.current) return;
      setClock(Date.now());
      if (result.user) {
        autoAttempted.current = result.user.uid;
        await finishAuthentication(result.user);
      } else Alert.alert(
        "OTP sent",
        "A new verification code was sent to your phone."
      );
    } catch (error) {
      if (!active.current || error.code === "auth/request-cancelled") return;
      const message = getFirebaseErrorMessage(error);
      setSendError(message);
      Alert.alert(
        "Could not resend OTP",
        message
      );
    } finally {
      busy.current = false;
      if (active.current) setIsResending(false);
    }
  };

  const handleCodeChange = (value) => {
    setCode(value.replace(/\D/g, "").slice(0, otpLength));
  };

  const maskedPhone = phoneNumber
    ? `${phoneNumber.slice(0, 3)} ******${phoneNumber.slice(-4)}`
    : "";

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "transparent" }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
    <ScrollView style={{ flex: 1, backgroundColor: "transparent" }} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.iconCircle}>
        <Text style={styles.iconText}>
          OTP
        </Text>
      </View>

      <Text style={styles.heading}>
        {isDemo ? "Demo access" : "Verify your phone"}
      </Text>
      <Text style={styles.description}>
        {isDemo ? "Enter the demo OTP below. This does not verify a real phone number."
          : verifiedUser ? `Phone verified: ${maskedPhone}.`
          : session.sent ? `Enter the ${otpLength}-digit code sent to ${maskedPhone}.`
            : `Request a verification code for ${maskedPhone}.`}
      </Text>

      <TextInput
        ref={otpInputRef}
        accessibilityLabel="One-time password"
        style={[styles.otpInput, code.length > 0 && styles.otpInputWithCode]}
        value={code}
        onChangeText={handleCodeChange}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={otpLength}
        editable={!isBusy && !verifiedUser}
        returnKeyType="done"
        onSubmitEditing={verifyOtp}
      />

      {isSendingCode ? (
        <Text style={styles.sessionMessage}>
          Requesting your verification code...
        </Text>
      ) : sendError || session.error ? (
        <Text style={styles.sessionMessage}>
          {sendError || getFirebaseErrorMessage(session.error)}
        </Text>
      ) : !verifiedUser && !session.canVerify ? (
        <Text style={styles.sessionMessage}>
          The verification session was interrupted. Request a new OTP.
        </Text>
      ) : null}

      <TouchableOpacity
        accessibilityRole="button"
        style={[
          styles.button,
          (isBusy || (!verifiedUser && !session.canVerify)) &&
            styles.buttonDisabled,
        ]}
        onPress={verifyOtp}
        disabled={isBusy || (!verifiedUser && !session.canVerify)}
        activeOpacity={0.82}
      >
        {isBusy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>
            {verifiedUser ? "Continue" : "Verify OTP"}
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        accessibilityRole="button"
        style={styles.resendButton}
        onPress={resendOtp}
        disabled={
          Boolean(verifiedUser) ||
          isBusy ||
          resendIn > 0 ||
          isResending
        }
      >
        <Text
          style={[
            styles.resendText,
            resendIn > 0 && styles.resendTextDisabled,
          ]}
        >
          {isResending
            ? "Sending..."
            : resendIn > 0
              ? `Resend OTP in ${resendIn}s`
              : "Resend OTP"}
        </Text>
      </TouchableOpacity>
      <DemoCredentials />
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "transparent",
    paddingHorizontal: 24,
    paddingTop: 70,
    paddingBottom: 32,
    alignItems: "center",
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#dcfce7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  iconText: {
    color: "#14532d",
    fontSize: 18,
    fontWeight: "900",
  },
  heading: {
    color: "#111827",
    fontSize: 25,
    fontWeight: "800",
  },
  description: {
    color: "#6b7280",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginTop: 10,
    marginBottom: 28,
  },
  otpInput: {
    width: "100%",
    minHeight: 62,
    backgroundColor: "#fcfffb",
    borderWidth: 1,
    borderColor: "#d7e6d6",
    borderRadius: 8,
    color: "#111827",
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
    paddingHorizontal: 16,
  },
  otpInputWithCode: {
    letterSpacing: 8,
  },
  sessionMessage: {
    alignSelf: "stretch",
    color: "#b45309",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },
  button: {
    width: "100%",
    minHeight: 58,
    backgroundColor: "#14532d",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },
  resendButton: {
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  resendText: {
    color: "#166534",
    fontSize: 15,
    fontWeight: "700",
  },
  resendTextDisabled: {
    color: "#9ca3af",
  },
});



