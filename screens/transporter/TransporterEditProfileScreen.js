import React from "react";

import EditFirestoreProfileForm from "../../components/EditFirestoreProfileForm";

export default function TransporterEditProfileScreen({
    navigation,
}) {
    return (
        <EditFirestoreProfileForm
            navigation={navigation}
            accentColor="#0f766e"
            role="Transporter"
            organizationLabel="Company Name"
        />
    );
}