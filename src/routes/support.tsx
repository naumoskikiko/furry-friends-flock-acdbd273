import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

// Pages load in the browser only (see RootComponent's <ClientOnly>): they use maps,
// device APIs and browser storage that cannot run during server rendering.
const SupportPage = lazy(() => import("@/pages/SupportPage"));

export const Route = createFileRoute("/support")({
  component: () => <SupportPage />,
});
