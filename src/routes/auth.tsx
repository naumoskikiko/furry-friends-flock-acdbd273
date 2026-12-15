import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

// Pages load in the browser only (see RootComponent's <ClientOnly>): they use maps,
// device APIs and browser storage that cannot run during server rendering.
const AuthPage = lazy(() => import("@/pages/AuthPage"));

export const Route = createFileRoute("/auth")({
  component: () => <AuthPage />,
});
