import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

// Pages load in the browser only (see RootComponent's <ClientOnly>): they use maps,
// device APIs and browser storage that cannot run during server rendering.
const ResetPasswordPage = lazy(() => import("@/pages/ResetPasswordPage"));

export const Route = createFileRoute("/reset-password")({
  component: () => <ResetPasswordPage />,
});
