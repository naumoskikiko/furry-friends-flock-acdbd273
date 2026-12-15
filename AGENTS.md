
## Architecture (TanStack Start)

- The web app runs on TanStack Start; pages are file routes under `src/routes/` that lazy-load the screen from `src/pages/`. Why: migrated from Vite + React Router; `src/pages/` keeps the screens unchanged.
- The whole app tree renders inside `<ClientOnly>` in `src/routes/__root.tsx`. Why: screens use maps, device APIs and browser storage that crash during server rendering; never import a page statically into a route file.
- Routing imports come from `@/lib/router-compat` (react-router-style `useNavigate`, `Link`, `useParams`, `useSearchParams`). Why: call sites keep react-router calling conventions; a bare-string `navigate()` on the TanStack import is a silent no-op.
- Sign-in-gated routes wrap the page in `<ProtectedRoute>` inside the route file. Why: there is no shared layout route; a route without the wrapper is public.
- Theme tokens stay HSL triplets in `src/styles.css`, mapped to Tailwind v4 colors with `hsl(var(--token))` in `@theme inline`. Why: components use `hsl(var(--x))` directly in inline styles.
- Backend functions stay as Supabase edge functions under `supabase/functions/`, not server functions. Why: the phone app is a separate build that calls them at their fixed URLs.
- TypeScript is strict (`strictNullChecks`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`); never add `@ts-nocheck` or `@ts-ignore`. Why: TanStack Router needs strict mode.

## Phone app (Expo, `expo/`)

- The phone app lives in `expo/` (Expo Router + NativeWind); the web app stays in `src/`. Why: one project ships both, sharing the same Lovable Cloud backend.
- Screens read people, pets and posts only through the helpers in `expo/lib/feed-data.ts`, never from inline arrays. Why: that module is the single seam to swap example data for the generated phone API client.
- Likes and follows go through `expo/lib/social.ts` (optimistic, persisted on the phone). Why: every tap is answered at once; the server call is added behind the same functions.
- Text weight is chosen with the font family classes (`font-body`, `font-strong`, `font-heavy`, `font-brand`), never `font-bold`/`font-semibold`. Why: Nunito loads one file per weight and a weight class falls back to the system face on Android.
- Tabs are declared once in `expo/lib/tabs.ts` and mapped by both `(tabs)/_layout.tsx` (native) and `_layout.web.tsx` (Quick view). Why: the two layouts must not drift.
