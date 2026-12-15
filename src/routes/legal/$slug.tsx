import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

// Pages load in the browser only (see RootComponent's <ClientOnly>): they use maps,
// device APIs and browser storage that cannot run during server rendering.
const LegalPage = lazy(() => import("@/pages/LegalPage"));

export const Route = createFileRoute("/legal/$slug")({
  component: () => <LegalPage />,
});
