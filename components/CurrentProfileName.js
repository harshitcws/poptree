import React from "react";

import { Text } from "react-native";

import useCurrentUserProfile from "../hooks/useCurrentUserProfile";

export default function CurrentProfileName({
  role,
  style,
  profileState,
}) {
  return profileState
    ? <ProfileNameText profileState={profileState} style={style} />
    : <SubscribedProfileName role={role} style={style} />;
}

function SubscribedProfileName({ role, style }) {
  const profileState = useCurrentUserProfile(role);
  return <ProfileNameText profileState={profileState} style={style} />;
}

function ProfileNameText({ profileState, style }) {
  const name = profileState.status === "ready"
    ? profileState.view.displayName
    : profileState.status === "loading"
      ? "Loading profile..."
      : "Profile unavailable";

  return (
    <Text style={style} numberOfLines={1}>
      {name}
    </Text>
  );
}
