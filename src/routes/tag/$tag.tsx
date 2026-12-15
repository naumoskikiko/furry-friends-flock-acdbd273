import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";

// Pages load in the browser only (see RootComponent's <ClientOnly>): they use maps,
// device APIs and browser storage that cannot run during server rendering.
const TagFeedPage = lazy(() => import("@/pages/TagFeedPage"));

export const Route = createFileRoute("/tag/$tag")({
  component: () => (
    <ProtectedRoute>
      <TagFeedPage />
    </ProtectedRoute>
  ),
});
