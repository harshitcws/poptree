import React from "react";

import EditFirestoreProfileForm from "../../components/EditFirestoreProfileForm";

export default function EditProfileScreen({
    navigation,
}) {
    return (
        <EditFirestoreProfileForm
            navigation={navigation}
            accentColor="#14532d"
            role="Farmer"
        />
    );
}