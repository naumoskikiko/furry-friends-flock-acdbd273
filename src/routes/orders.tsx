import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";

// Pages load in the browser only (see RootComponent's <ClientOnly>): they use maps,
// device APIs and browser storage that cannot run during server rendering.
const OrdersPage = lazy(() => import("@/pages/OrdersPage"));

export const Route = createFileRoute("/orders")({
  component: () => (
    <ProtectedRoute>
      <OrdersPage />
    </ProtectedRoute>
  ),
});
