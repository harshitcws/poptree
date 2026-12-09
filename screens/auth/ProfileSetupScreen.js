import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { auth } from "../../firebaseConfig";
import {
  getFirebaseErrorMessage,
  getUserProfile,
  saveVerifiedUserProfile,
} from "../../utils/firebaseAuth";
import {
  saveSelectedRole,
} from "../../utils/userRoleSession";

const ORGANIZATION_LABELS = {
  Aadti: "Business Name",
  Contractor: "Business Name",
  Nursery: "Nursery Name",
  Transporter: "Company Name",
};

export default function ProfileSetupScreen({
  navigation,
  route,
}) {
  const [displayName, setDisplayName] = useState("");
  const [organizationName, setOrganizationName] =
    useState("");
  const [locality, setLocality] = useState("");
  const [district, setDistrict] = useState("");
  const [storedRole, setStoredRole] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const user = auth?.currentUser || null;
  const selectedRole =
    route?.params?.selectedRole || storedRole;
  const organizationLabel =
    ORGANIZATION_LABELS[selectedRole];

  const localityLabel = useMemo(
    () => selectedRole === "Farmer" ? "Village" : "City / Town",
    [selectedRole]
  );

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      if (!user) {
        navigation.reset({
          index: 0,
          routes: [{ name: "RoleSelection" }],
        });
        return;
      }

      try {
        const profile = await getUserProfile(user.uid);

        if (profile && isMounted) {
          setDisplayName(profile.displayName || "");
          setOrganizationName(
            profile.organizationName || ""
          );
          setLocality(profile.locality || "");
          setDistrict(profile.district || "");
          setStoredRole(profile.selectedRole || "");
        }
      } catch (error) {
        if (isMounted) {
          Alert.alert(
            "Could not load profile",
            getFirebaseErrorMessage(error)
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [navigation, user]);

  const saveProfile = async () => {
    if (!selectedRole || !user) {
      Alert.alert(
        "Session expired",
        "Select your role and verify your phone number again."
      );
      navigation.reset({
        index: 0,
        routes: [{ name: "RoleSelection" }],
      });
      return;
    }

    try {
      setIsSaving(true);

      const screen = await saveVerifiedUserProfile({
        user,
        roleName: selectedRole,
        displayName,
        organizationName,
        locality,
        district,
      });

      await saveSelectedRole(selectedRole);

      navigation.reset({
        index: 0,
        routes: [{ name: screen }],
      });
    } catch (error) {
      Alert.alert(
        "Could not save profile",
        getFirebaseErrorMessage(error)
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="#14532d"
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.intro}>
          <Text style={styles.introTitle}>
            Complete your verified profile
          </Text>
          <Text style={styles.introText}>
            These details are stored with your verified phone account.
          </Text>
        </View>

        <Text style={styles.label}>
          Verified Mobile Number
        </Text>
        <View style={styles.readOnlyField}>
          <Text style={styles.readOnlyText}>
            {user?.phoneNumber || route?.params?.phoneNumber}
          </Text>
          <Text style={styles.verifiedText}>
            Verified
          </Text>
        </View>

        <Text style={styles.label}>
          Account Holder Name
        </Text>
        <TextInput
          accessibilityLabel="Account holder name"
          style={styles.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Enter full name"
          autoCapitalize="words"
          maxLength={100}
          editable={!isSaving}
        />

        {organizationLabel ? (
          <>
            <Text style={styles.label}>
              {organizationLabel}
            </Text>
            <TextInput
              accessibilityLabel={organizationLabel}
              style={styles.input}
              value={organizationName}
              onChangeText={setOrganizationName}
              placeholder={`Enter ${organizationLabel.toLowerCase()}`}
              autoCapitalize="words"
              maxLength={120}
              editable={!isSaving}
            />
          </>
        ) : null}

        <Text style={styles.label}>
          {localityLabel}
        </Text>
        <TextInput
          accessibilityLabel={localityLabel}
          style={styles.input}
          value={locality}
          onChangeText={setLocality}
          placeholder={`Enter ${localityLabel.toLowerCase()}`}
          autoCapitalize="words"
          maxLength={100}
          editable={!isSaving}
        />

        <Text style={styles.label}>
          District
        </Text>
        <TextInput
          accessibilityLabel="District"
          style={styles.input}
          value={district}
          onChangeText={setDistrict}
          placeholder="Enter district"
          autoCapitalize="words"
          maxLength={100}
          editable={!isSaving}
          returnKeyType="done"
          onSubmitEditing={saveProfile}
        />

        <TouchableOpacity
          accessibilityRole="button"
          style={[
            styles.saveButton,
            isSaving && styles.buttonDisabled,
          ]}
          onPress={saveProfile}
          disabled={isSaving}
          activeOpacity={0.82}
        >
          {isSaving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveText}>
              Save and Continue
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    alignItems: "center",
    justifyContent: "center",
  },
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  content: {
    padding: 20,
    paddingBottom: 50,
  },
  intro: {
    backgroundColor: "#ecfdf5",
    borderWidth: 1,
    borderColor: "#bbf7d0",
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
  },
  introTitle: {
    color: "#14532d",
    fontSize: 18,
    fontWeight: "800",
  },
  introText: {
    color: "#4b5563",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  label: {
    color: "#111827",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 14,
    marginBottom: 8,
  },
  input: {
    minHeight: 54,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    color: "#111827",
    fontSize: 16,
    paddingHorizontal: 15,
  },
  readOnlyField: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    paddingHorizontal: 15,
  },
  readOnlyText: {
    color: "#374151",
    fontSize: 16,
    fontWeight: "600",
  },
  verifiedText: {
    color: "#166534",
    fontSize: 13,
    fontWeight: "800",
  },
  saveButton: {
    minHeight: 58,
    backgroundColor: "#14532d",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 28,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  saveText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },
});

