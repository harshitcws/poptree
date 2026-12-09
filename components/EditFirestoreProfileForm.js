import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
} from "react-native";

import {
  ProfileDataState,
} from "./FirebaseProfileSections";
import useCurrentUserProfile from "../hooks/useCurrentUserProfile";
import {
  updateCurrentUserProfile,
} from "../utils/firestoreData";
import {
  getFirebaseErrorMessage,
} from "../utils/firebaseAuth";

function valuesFromProfile(profile) {
  return {
    displayName: String(profile?.displayName || ""),
    organizationName: String(
      profile?.organizationName || ""
    ),
    locality: String(profile?.locality || ""),
    district: String(profile?.district || ""),
  };
}

function profileVersion(profile, uid) {
  const updatedAt = profile?.updatedAt;
  const timestamp = typeof updatedAt?.toMillis === "function"
    ? updatedAt.toMillis()
    : "";

  return [
    uid,
    profile?.displayName,
    profile?.organizationName,
    profile?.locality,
    profile?.district,
    timestamp,
  ].join(":");
}

export default function EditFirestoreProfileForm({
  navigation,
  accentColor,
  organizationLabel,
  role,
}) {
  const profileState = useCurrentUserProfile(role);
  const [displayName, setDisplayName] = useState("");
  const [organizationName, setOrganizationName] =
    useState("");
  const [locality, setLocality] = useState("");
  const [district, setDistrict] = useState("");
  const [initialValues, setInitialValues] = useState(null);
  const [loadedVersion, setLoadedVersion] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const formValues = useMemo(
    () => ({
      displayName,
      organizationName,
      locality,
      district,
    }),
    [displayName, district, locality, organizationName]
  );
  const isDirty = Boolean(
    initialValues &&
    Object.keys(formValues).some(
      (key) => formValues[key] !== initialValues[key]
    )
  );
  const currentVersion = profileVersion(
    profileState.profile,
    profileState.user?.uid
  );

  useEffect(() => {
    if (
      profileState.status !== "ready" ||
      !profileState.profile ||
      currentVersion === loadedVersion ||
      (initialValues && (isDirty || isSaving))
    ) {
      return;
    }

    const nextValues = valuesFromProfile(
      profileState.profile
    );

    setDisplayName(nextValues.displayName);
    setOrganizationName(nextValues.organizationName);
    setLocality(nextValues.locality);
    setDistrict(nextValues.district);
    setInitialValues(nextValues);
    setLoadedVersion(currentVersion);
  }, [
    currentVersion,
    initialValues,
    isDirty,
    isSaving,
    loadedVersion,
    profileState.profile,
    profileState.status,
  ]);

  const saveProfile = async () => {
    if (isSaving || !initialValues) {
      return;
    }

    setIsSaving(true);

    try {
      const values = {
        displayName: displayName.trim(),
        locality: locality.trim(),
        district: district.trim(),
      };

      if (organizationLabel) {
        values.organizationName =
          organizationName.trim();
      }

      const updatedProfile =
        await updateCurrentUserProfile(
          values,
          role
        );
      const nextValues =
        valuesFromProfile(updatedProfile);

      setDisplayName(nextValues.displayName);
      setOrganizationName(nextValues.organizationName);
      setLocality(nextValues.locality);
      setDistrict(nextValues.district);
      setInitialValues(nextValues);
      setLoadedVersion(currentVersion);

      Alert.alert(
        "Profile updated",
        "Your profile changes are now synchronized.",
        [
          {
            text: "OK",
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        "Could not update profile",
        getFirebaseErrorMessage(error)
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (profileState.status !== "ready") {
    return (
      <ProfileDataState
        accentColor={accentColor}
        navigation={navigation}
        retry={profileState.retry}
        role={role}
        status={profileState.status}
        errorMessage={profileState.errorMessage}
      />
    );
  }

  if (!initialValues) {
    return (
      <ProfileDataState
        accentColor={accentColor}
        navigation={navigation}
        retry={profileState.retry}
        role={role}
        status="loading"
        errorMessage=""
      />
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.label}>
        Account Holder Name
      </Text>
      <TextInput
        style={styles.input}
        value={displayName}
        onChangeText={setDisplayName}
        editable={!isSaving}
        autoCapitalize="words"
        maxLength={100}
      />

      {organizationLabel ? (
        <>
          <Text style={styles.label}>
            {organizationLabel}
          </Text>
          <TextInput
            style={styles.input}
            value={organizationName}
            onChangeText={setOrganizationName}
            editable={!isSaving}
            autoCapitalize="words"
            maxLength={120}
          />
        </>
      ) : null}

      <Text style={styles.label}>
        Verified Mobile Number
      </Text>
      <TextInput
        style={[styles.input, styles.readOnlyInput]}
        value={profileState.profile.phoneNumber || ""}
        editable={false}
      />

      <Text style={styles.label}>
        Locality / City
      </Text>
      <TextInput
        style={styles.input}
        value={locality}
        onChangeText={setLocality}
        editable={!isSaving}
        autoCapitalize="words"
        maxLength={100}
      />

      <Text style={styles.label}>
        District / State
      </Text>
      <TextInput
        style={styles.input}
        value={district}
        onChangeText={setDistrict}
        editable={!isSaving}
        autoCapitalize="words"
        maxLength={100}
      />

      <TouchableOpacity
        style={[
          styles.saveButton,
          {
            backgroundColor: accentColor,
          },
          (isSaving || !isDirty) &&
            styles.disabledButton,
        ]}
        disabled={isSaving || !isDirty}
        onPress={saveProfile}
      >
        {isSaving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.saveText}>
            Save Changes
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  content: {
    padding: 20,
    paddingBottom: 50,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  readOnlyInput: {
    backgroundColor: "#e5e7eb",
    color: "#64748b",
  },
  saveButton: {
    minHeight: 56,
    padding: 18,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 30,
  },
  disabledButton: {
    opacity: 0.65,
  },
  saveText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});