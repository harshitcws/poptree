import useCurrentUserProfile from "../hooks/useCurrentUserProfile";

export default function OrdersHeaderTitle({ fallback }) {
  const { profile } = useCurrentUserProfile();
  return profile?.selectedRole === "Farmer" ? "My Booking" : fallback;
}
