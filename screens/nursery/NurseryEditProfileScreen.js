import React from "react";

import EditFirestoreProfileForm from "../../components/EditFirestoreProfileForm";

export default function NurseryEditProfileScreen({
    navigation,
}) {
    return (
        <EditFirestoreProfileForm
            navigation={navigation}
            accentColor="#166534"
            role="Nursery"
            organizationLabel="Nursery Name"
        />
    );
}