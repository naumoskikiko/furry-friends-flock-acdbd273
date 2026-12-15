/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string;
  readonly VITE_SUPABASE_PROJECT_ID: string;
  readonly VITE_USE_LOVABLE_CLOUD?: string;
  readonly VITE_APP_VERSION?: string;
  readonly VITE_APP_BUILD_ID?: string;
  readonly VITE_APP_BUILD_MODE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// The plugin ships no types; it only patches Leaflet's prototypes as a side effect.
declare module "leaflet-rotate";
