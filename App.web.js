import PopWoodCompanyWebsite from "./screens/website/PopWoodCompanyWebsite";
import React, { Suspense } from "react";
import AccountDeletionScreen from "./screens/AccountDeletionScreen";
import { isDemoEnabled } from "./utils/demoSession";
const DemoApp = React.lazy(() => import("./App.js").then((module) => ({ default: module.NativeApp })));

export default function WebApp() {
  const path = typeof window !== "undefined" ? window.location.pathname.replace(/\/$/, "") : "";
  if (path === "/delete-account") return <AccountDeletionScreen />;
  if (path === "/demo" && isDemoEnabled()) return <Suspense fallback={<p>Loading PopTree demo...</p>}><DemoApp /></Suspense>;
  return <PopWoodCompanyWebsite />;
}
