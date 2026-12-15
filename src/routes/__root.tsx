import type { QueryClient } from "@tanstack/react-query";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  ClientOnly,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { Suspense, lazy, useEffect, type ReactNode } from "react";

import AnalyticsRouteTracker from "@/components/AnalyticsRouteTracker";
import CloudDisabledBanner from "@/components/CloudDisabledBanner";
import ErrorBoundary from "@/components/ErrorBoundary";
import NativeShell from "@/components/NativeShell";
import OfflineBanner from "@/components/OfflineBanner";
import SkipToContent from "@/components/SkipToContent";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { applyCloudKillSwitch } from "@/lib/cloudKillSwitch";
import { reportCrash } from "@/lib/crashReporter";
import { reportLovableError } from "@/lib/lovable-error-reporting";

import appCss from "../styles.css?url";

// ported from main.tsx
// MUST run before any module touches the backend client / network so that every
// Lovable Cloud call is neutralized when USE_LOVABLE_CLOUD = false. See src/config/cloudFlag.ts.
if (typeof window !== "undefined") {
  applyCloudKillSwitch();
}

const NotFound = lazy(() => import("@/pages/NotFound"));

const DESCRIPTION =
  "PetKeep is a social pet community and care platform connecting pet owners, sitters, and local businesses.";

/** Lightweight fallback shown while a lazy route chunk loads. */
const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
  </div>
);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        {
          name: "viewport",
          content:
            "width=device-width, initial-scale=1.0, viewport-fit=cover, maximum-scale=1",
        },
        { title: "PetKeep — Social pet community & care" },
        { name: "description", content: DESCRIPTION },
        { name: "author", content: "PetKeep" },
        {
          name: "theme-color",
          content: "hsl(25, 90%, 55%)",
          media: "(prefers-color-scheme: light)",
        },
        {
          name: "theme-color",
          content: "hsl(25, 90%, 55%)",
          media: "(prefers-color-scheme: dark)",
        },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-status-bar-style", content: "default" },
        { name: "apple-mobile-web-app-title", content: "PetKeep" },
        { name: "mobile-web-app-capable", content: "yes" },
        { name: "format-detection", content: "telephone=no" },
        { property: "og:type", content: "website" },
        { property: "og:title", content: "PetKeep" },
        { property: "og:description", content: DESCRIPTION },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:site", content: "@PetKeep" },
        { name: "twitter:title", content: "PetKeep" },
        { name: "twitter:description", content: DESCRIPTION },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        {
          rel: "preconnect",
          href: "https://fonts.gstatic.com",
          crossOrigin: "anonymous",
        },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800;900&family=Quicksand:wght@400;500;600;700&display=swap",
        },
        {
          rel: "icon",
          type: "image/x-icon",
          href: "/favicon.ico",
          sizes: "any",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "32x32",
          href: "/favicon-32.png",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "16x16",
          href: "/favicon-16.png",
        },
        {
          rel: "apple-touch-icon",
          sizes: "180x180",
          href: "/icons/icon-180.png",
        },
        {
          rel: "apple-touch-icon",
          sizes: "167x167",
          href: "/icons/icon-167.png",
        },
        {
          rel: "apple-touch-icon",
          sizes: "152x152",
          href: "/icons/icon-152.png",
        },
        { rel: "manifest", href: "/manifest.webmanifest" },
      ],
    }),
    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: () => (
      <ClientOnly fallback={<RouteFallback />}>
        <Suspense fallback={<RouteFallback />}>
          <NotFound />
        </Suspense>
      </ClientOnly>
    ),
    errorComponent: RootErrorComponent,
  },
);

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  // ported from main.tsx — global runtime safety nets. Routes uncaught issues through
  // the central crash reporter so they carry route, user and app-version context.
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      // Don't spam the console for ResizeObserver errors (browser noise).
      if (event.message?.includes("ResizeObserver loop")) {
        event.stopImmediatePropagation();
        return;
      }
      reportCrash("window-error", event.error ?? event.message);
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      reportCrash("unhandled-rejection", event.reason);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  // The app is a signed-in, device-API-heavy experience (maps, geolocation, native shell,
  // browser storage), so the whole tree renders in the browser only; the server sends the
  // document shell, head tags and the loading fallback.
  return (
    <ClientOnly fallback={<RouteFallback />}>
      <ErrorBoundary area="the app">
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <LanguageProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <SkipToContent />
                <NativeShell />
                <OfflineBanner />
                <CloudDisabledBanner />
                <AnalyticsRouteTracker />
                <ErrorBoundary area="this page">
                  <Suspense fallback={<RouteFallback />}>
                    {/* Primary landmark — target of the SkipToContent link.
                        tabIndex=-1 lets us programmatically focus it on route change. */}
                    <main
                      id="main-content"
                      tabIndex={-1}
                      className="outline-hidden"
                    >
                      <Outlet />
                    </main>
                  </Suspense>
                </ErrorBoundary>
              </TooltipProvider>
            </LanguageProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </ClientOnly>
  );
}

function RootErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="max-w-sm text-center">
        <h1 className="text-2xl font-bold text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our side. You can try again or head back home.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
          >
            Try again
          </button>
          <Link
            to="/"
            className="rounded-full border border-border px-5 py-2 text-sm font-semibold text-foreground"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
