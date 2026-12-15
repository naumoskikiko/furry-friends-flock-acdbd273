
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
- The phone reads and writes backend data only through operations under `src/routes/api/public/` (zod schemas in `src/lib/api-schemas/`) called via the generated `expo/lib/api.gen.ts`; run `bun run gen:api` after changing one. Why: installed phone builds depend on those schemas, and direct table calls from the phone are invisible to the compatibility check.
- Feed, profile and photo screens still read example data, only through the helpers in `expo/lib/feed-data.ts`. Why: that module is the single seam to swap for real operations once sign-in exists.
- Phone screens load with `useLoad` from `expo/lib/use-load.ts` and show `SkeletonRows`/`SkeletonGrid`/`LoadProblemView`. Why: every wait keeps the layout's shape and every failure offers a retry.
- Cart rules (stock limit, subtotal, MKD format) live in `expo/lib/cart-math.ts` with tests in `cart-math.test.ts` (`bun test lib` from `expo/`); `expo/lib/cart.ts` only stores and publishes. Why: money rules stay pure and tested.
- A SELECT policy that calls `has_role` is `TO authenticated`, with a separate `TO anon` policy holding only the public condition. Why: `has_role` is revoked from signed-out visitors, so one shared policy fails every signed-out read.
- Likes and follows go through `expo/lib/social.ts` (optimistic, persisted on the phone). Why: every tap is answered at once; the server call is added behind the same functions.
- Text weight is chosen with the font family classes (`font-body`, `font-strong`, `font-heavy`, `font-brand`), never `font-bold`/`font-semibold`. Why: Nunito loads one file per weight and a weight class falls back to the system face on Android.
- Tabs are declared once in `expo/lib/tabs.ts` and mapped by both `(tabs)/_layout.tsx` (native) and `_layout.web.tsx` (Quick view). Why: the two layouts must not drift.
- Phone sign-in, sign-up and sign-out go through `expo/lib/account.ts`, which wraps the skill-owned `supabase-auth.ts` with the two-step check and the terms acceptance. Why: the skill file is replaced on updates, so app rules cannot live in it.
- Chat screens refetch on a ring from `expo/lib/doorbell.ts`: one shared private channel `user:<id>`, event `messages_changed`, sent by the `ring_message_participants` trigger with no payload. Why: installed builds hard-code the topic and event, so those names are append-only and never carry data.
- Messages are marked read with the `mark_conversation_read` database function, on web and phone. Why: row-level security lets only the sender update a message, so a reader's direct update changes nothing.
- A screen that needs an account renders `SignInPrompt`; Feed, Explore and Market stay open signed out. Why: the stores require a guest path.
- Store follower totals come from `store_follower_count`, and a customer's view of a provider's blocked times from `get_provider_blocked_times`; the tables themselves return only the caller's own rows. Why: follower names and a provider's private block reasons must not be readable by other members.
- A profile row is invisible to anyone its owner has blocked (`users_who_blocked_me` in the `profiles` SELECT policy); code that reads another person's profile must handle it being absent. Why: blocking hides the blocker from the blocked person.
- The phone map is one self-contained Leaflet page (`expo/lib/map-html.ts`) that `PlacesMap` shows in a web view on phones and in a frame in Quick view; its library and place symbols are generated into `expo/lib/map-assets.gen.ts` with `bun scripts/gen-phone-map.mjs`. Why: no map key or account is needed, it matches the web's OpenStreetMap, and a phone app must not fetch code at runtime.
- The phone reads the person's position only through `expo/lib/location.ts`, and asks only via `useLocationAsk` after a tap. Why: it never prompts on open, and the module is loaded behind a check because older installed builds lack it.
- Whether a tracker may be followed is decided only by `planOf` in `src/lib/api-schemas/tracker.ts`, read through `src/lib/tracker-access.ts`; tracker positions, paths and safe zones are served only while it says active, and no phone operation creates or changes a plan. Why: tracking is paid, so the phone must never be able to turn it on for itself.
- Tracker plans are sold in the phone app only through App Store and Google Play purchases, never a card form, web checkout or a link to one. Why: store rules for digital subscriptions; the buy step is added with the store products, not before.
- The phone talks to trackers only through `expo/lib/tracker-link.ts` (loaded behind a check for the Bluetooth module, asked for only after a tap), with message parsing in `expo/lib/tracker-payload.ts`. Why: older installed builds lack the module, and the message format is tested without a device.
- Bluetooth retries only check granted permissions; permission requests and first iOS manager creation require a tap. Why: a remembered connection is not consent to a new permission prompt.
- The phone map draws OpenStreetMap's own pictures, each requested with `referrerPolicy: "origin"`, with openstreetmap.de as the spare the page switches to by itself. Why: that server answers a page that sends no address with a "blocked" picture, and CARTO's free pictures now need a key.
- Place names, section titles, search matching and list order for Explore live in `expo/lib/places.ts` (`placeKind`, `PLACE_SECTIONS`, `placeMatches`, `orderPlaces`) and follow the website's Explore wording and rules. Why: the owner wants the phone section to match the website's, so both screens and the map read one source.
