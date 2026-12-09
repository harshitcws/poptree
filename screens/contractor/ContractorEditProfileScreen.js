import React from "react";

import EditFirestoreProfileForm from "../../components/EditFirestoreProfileForm";

export default function ContractorEditProfileScreen({
    navigation,
}) {
    return (
        <EditFirestoreProfileForm
            navigation={navigation}
            accentColor="#7c2d12"
            role="Contractor"
            organizationLabel="Business Name"
        />
    );
}