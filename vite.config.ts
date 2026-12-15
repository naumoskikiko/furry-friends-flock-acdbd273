// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { readFileSync } from "fs";
import path from "path";

import { apiContractPlugin } from "./scripts/api-contract";

// Read the app version from package.json at build time. Falls back to "0.0.0"
// if the file can't be parsed for any reason — never block the build on this.
function readAppVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(path.resolve(process.cwd(), "package.json"), "utf-8"));
    return typeof pkg.version === "string" && pkg.version.length > 0 ? pkg.version : "0.0.0";
  } catch {
    return "0.0.0";
  }
}

// Short build identifier — prefer a commit SHA when available, otherwise an ISO timestamp.
const buildId =
  process.env["LOVABLE_BUILD_SHA"] ||
  process.env["VERCEL_GIT_COMMIT_SHA"] ||
  process.env["GITHUB_SHA"] ||
  new Date().toISOString();

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    // Regenerates the phone app's typed client whenever a route under src/routes/api/public changes.
    plugins: [apiContractPlugin()],
    build: {
      assetsInlineLimit: 4096,
      chunkSizeWarningLimit: 1000,
    },
    define: {
      // Exposed to client code as `import.meta.env.VITE_APP_VERSION` etc.
      "import.meta.env.VITE_APP_VERSION": JSON.stringify(readAppVersion()),
      "import.meta.env.VITE_APP_BUILD_ID": JSON.stringify(buildId.slice(0, 12)),
      "import.meta.env.VITE_APP_BUILD_MODE": JSON.stringify(process.env["NODE_ENV"] ?? "production"),
    },
  },
});
