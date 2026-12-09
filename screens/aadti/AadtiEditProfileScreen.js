import React from "react";

import EditFirestoreProfileForm from "../../components/EditFirestoreProfileForm";

export default function AadtiEditProfileScreen({
  navigation,
}) {
  return (
    <EditFirestoreProfileForm
      navigation={navigation}
      accentColor="#14532d"
      organizationLabel="Business Name"
      role="Aadti"
    />
  );
}