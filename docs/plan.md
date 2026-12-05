# Watched Movies Mobile — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the Watched Movies web app (https://github.com/kalgo4444/watched-movies) as a native iOS/Android Expo app with the same features: email/password auth, TMDB search, movie details, mark as watched (date + optional 1–10 rating), list and remove watched movies.

**Architecture:** Screens are native (Expo Router `NativeTabs` + `Stack`, `@expo/ui` controls), not a webview. The TMDB key stays secret in **Expo Router API routes** (`src/app/api/**+api.ts`) that verify the caller's Supabase access token sent as `Authorization: Bearer <token>`; they replace the web app's server functions. The app talks to Supabase directly for auth (session in AsyncStorage) and for reading/deleting its own `watched_movies` rows (RLS already scopes them); adding a row goes through `POST /api/watched` so the movie snapshot comes from TMDB, never from the client — same as the web app.

**Tech Stack:** Expo SDK 58, Expo Router (typed routes, API routes), React 19 + React Compiler, `@expo/ui`, `expo-image`, `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, `@tanstack/react-query`, Jest (`jest-expo`).

**Spec:** The web app itself — https://github.com/kalgo4444/watched-movies (README "What it can do", `src/` behavior, `supabase/schema.sql`). Values and copy the port must keep are copied into Global Constraints below; the web files to port from are named in each task as `web:<path>`.

## Testing Strategy

- Automated tests cover **only** code where a bug is silent, costly, or hard to reproduce by hand: local-day date conversion, API auth (TMDB key protection), the watched insert (TMDB snapshot, duplicate → 409), token refresh / 401 handling, and cache clearing on logout. About 13 tests in 6 files.
- Everything else (formatting, pagination, query options, Supabase call shapes, UI) is checked by the **manual run** step of its task.
- Manual runs during Tasks 4–8 use the **iOS simulator only**. Android gets one full pass in Task 9.
- No TDD order required: write the code first, then its tests.

## Global Constraints

- **New packages (approve before Task 1):** `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, `@tanstack/react-query`; dev: `jest`, `jest-expo`. Nothing else. No `date-fns`, no `react-native-url-polyfill` unless Review Focus #6 fires (ask first).
- Install native-facing packages with `npx expo install …`, dev ones with `npx expo install jest jest-expo -- --save-dev`.
- Reuse the web app's Supabase project. `supabase/schema.sql` is unchanged — no DB migration. Table name `watched_movies`.
- Env (`.env`, never committed): `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (client + server), `TMDB_API_KEY` (server only — v4 Read Access Token sent as Bearer, **never** `EXPO_PUBLIC_`). Optional `TMDB_BASE_URL` (default `https://api.themoviedb.org/3`). Client code must read env as literal `process.env.EXPO_PUBLIC_X` (Expo inlines only static access).
- Limits: `MIN_PASSWORD_LENGTH = 8`, `MAX_QUERY_LENGTH = 100`, `MAX_TMDB_PAGE = 500`, search `MAX_PAGES = 10`, search debounce `400` ms, TMDB timeout `10_000` ms, movie details `staleTime` 24 h, search `staleTime` 1 h, Postgres int max `2_147_483_647`.
- Watched list order: `watched_at` desc, then `created_at` desc.
- TMDB images: `https://image.tmdb.org/t/p/{size}{path}`; card poster `w342`, details poster `w500`, backdrop `w1280`.
- Lint rules (oxlint, all errors): no `any`, no `console`, no non-null `!`, no unsafe `as`, no floating promises. Run `npm run lint` and `npx tsc --noEmit` after each task; `npm test` after each task that adds tests and before the final commit. Prettier: tabs, single quotes.
- React Compiler is on: no `useMemo`/`useCallback`/`memo`.
- Every screen works in light and dark mode (use `useThemeColors()` from Task 5 or `@expo/ui`, never hard-coded black/white).
- Files under `src/app/` are routes: **no tests or helpers there**. Server logic lives in `src/server/`, route files only delegate.
- Keep the web app's folder layout (`entities/`, `features/`, `shared/`) under `src/`; `pages/`, `routes/`, `widgets/` are replaced by `src/app/`.
- Copy, verbatim from the web app:
  - Auth: `Email is required` · `Password is required` · `Password must be at least 8 characters` · `Invalid email or password` · `Too many attempts. Try again later.` · `Could not create the account. If you already have one, log in.` · `Check your email. If you already have an account, log in.` · `Account created. Please log in.` · `Could not log out. Try again.` · `Log out`
  - Login screen: title `Log in`, description `Welcome back to your movie diary.`, button `Log in`, footer `No account?` + `Register`. Register screen: `Register`, `Start your watched movies diary.`, `Create account`, `Already have an account?` + `Log in`. Pending button: `Please wait…`
  - Generic: `Something went wrong. Try again.` · error view `Something went wrong` / `Please try again.` / `Try again`
  - List: `My movies` · `You haven't marked any movies as watched yet.` · `Find a movie` · `Could not load your movies`
  - Search: `Search movies…` · `Type a movie title to search.` · `No movies found for "{query}".`
  - Watched: `Mark as watched` · `Watched` · `Remove` · `Removing…` · `Remove from watched?` · `Your watched date and rating for "{title}" will be deleted.` · `Watched on` · `My rating` · `Save` · `Saving…` · `Could not save. Try again.` · `Could not remove. Try again.` · `Already in your watched list` · `Movie not found`
  - Info: `My rating: {n}/10` or `My rating: —` · `Watched: {d MMM yyyy}` · `TMDB rating: {x.x}` or `TMDB rating: —`
  - Not found: `Page not found` · `This page or movie doesn't exist.` · `Go to my movies`
  - Attribution (TMDB terms, shown on Search): `This product uses the TMDB API but is not endorsed or certified by TMDB.`

## Review Focus

1. **Session expires or is revoked while the app is backgrounded**: the next API call must use a refreshed token, and a 401 must land the user on Log in, not on an endless error. → Task 3 tests `apiFetch` reads the token per call and `createQueryClient` calls `onUnauthorized` on `ApiError(401)`; Task 9 checks it end to end with a revoked session.
2. **Watched date picked late at night in UTC+X**: `2026-03-10 23:30` local must save as `2026-03-10`, not the UTC day. → Task 1 tests `toIsoDay` uses local date parts.
3. **TMDB down or slow**: search/details show the error view with Try again, never an endless spinner; the API returns `502` instead of crashing. → Task 2 tests TMDB 500 → 502.
4. **Double-tapping Save / saving an already-watched movie**: the user sees `Already in your watched list`, not a generic error. → Task 2 tests Postgres `23505` → `409`; Task 3 tests `apiFetch` passes the server message through.
5. **Logging out and in as another user**: no previous user's list or marks are visible. → Task 3 tests `logout()` clears the query cache.
6. **Supabase on Hermes**: if any Supabase call throws about `URL`/`URLSearchParams` not implemented, stop and ask to add `react-native-url-polyfill` (import `react-native-url-polyfill/auto` first in `src/shared/lib/supabase.ts`). Checked by the manual run in Task 4 (iOS) and Task 9 (Android).

---

## File Structure

```
src/
  app/                                  routes only
    _layout.tsx                         providers, splash, Stack.Protected auth gate
    +not-found.tsx                      renders NotFoundView
    (auth)/_layout.tsx, login.tsx, register.tsx
    (tabs)/_layout.tsx                  NativeTabs: Movies, Search
    (tabs)/movies/_layout.tsx, index.tsx
    (tabs)/search/_layout.tsx, index.tsx
    movie/[id].tsx                      details (pushed over the tabs)
    mark-watched/[id].tsx               form sheet
    api/movies/search+api.ts            GET  → src/server/movie-handlers.ts
    api/movies/[id]+api.ts              GET  → src/server/movie-handlers.ts
    api/watched+api.ts                  POST → src/server/watched-handlers.ts
  server/                               runs only inside API routes
    env.ts  auth.ts  tmdb.ts  movie-handlers.ts  watched-handlers.ts
  shared/
    config/env.ts                       client EXPO_PUBLIC_* values
    lib/supabase.ts  lib/date.ts  lib/use-debounced-value.ts
    api/api-fetch.ts  api/query-client.ts
    ui/theme.ts  ui/query-states.tsx    LoadingView, ErrorView, NotFoundView
  entities/
    movie/model/{types,movie-id}.ts
    movie/lib/{image-url,release-year,runtime}.ts
    movie/api/movie-queries.ts
    movie/ui/movie-card.tsx
    watched/model/types.ts  watched/api/watched-queries.ts  watched/ui/watched-info.tsx
  features/
    auth/model/{credentials,session}.ts(x)  auth/api/auth.ts  auth/ui/{auth-form,logout-button}.tsx
    search-movies/model/pages.ts  search-movies/api/search-query.ts
    toggle-watched/model/{input,watched-list,use-watched-mutations}.ts
    toggle-watched/api/watched-actions.ts
    toggle-watched/ui/{watched-button,rating-picker}.tsx
```

Test files (never under `src/app/`), next to the file they test:

```
src/shared/lib/date.test.ts
src/server/movie-handlers.test.ts
src/server/watched-handlers.test.ts
src/shared/api/api-fetch.test.ts
src/shared/api/query-client.test.ts
src/features/auth/api/auth.test.ts
```

---

### Task 1: Test runner, env, and ported domain logic

**Files:**

- Modify: `package.json` (deps, `"test": "jest"`, jest config), `.gitignore`, `.env.example`
- Create: `src/entities/movie/model/types.ts`, `movie-id.ts`; `src/entities/movie/lib/image-url.ts`, `release-year.ts`, `runtime.ts`; `src/entities/watched/model/types.ts`; `src/shared/lib/date.ts`; `src/features/toggle-watched/model/input.ts`, `watched-list.ts`; `src/features/search-movies/model/pages.ts`
- Test: `src/shared/lib/date.test.ts`

**Interfaces:**

- Consumes: nothing.
- Produces:
  - Types `MovieShort`, `Genre`, `MovieDetails`, `SearchMoviesResponse` (copy `web:src/entities/movie/model/types.ts`), `WatchedMovie` (copy `web:src/entities/watched/model/types.ts`).
  - `movie-id.ts` holds all id/query validation (merges the web's `tmdb-id.ts`, `max-query-length.ts` and `web:src/pages/movie-details/model/movie-id.ts`): `isValidTmdbId(id: unknown): id is number` · `MAX_QUERY_LENGTH = 100` · `parseMovieId(raw: string): number | null`.
  - `tmdbImageUrl(path: string | null, size: ImageSize): string | null` (no placeholder constant — the UI draws one) · `releaseYear(date: string | null): string | null` · `formatRuntime(minutes: number | null): string | null`.
  - `toIsoDay(date: Date): string` ("YYYY-MM-DD" from **local** parts) · `formatDay(isoDay: string): string` ("10 Mar 2026").
  - `AddWatchedInput`, `parseAddWatchedInput(input: unknown): AddWatchedInput | string` (copy `web:…/toggle-watched/model/input.ts`).
  - `insertWatched(list, movie)`, `removeWatched(list, tmdbId)` (copy `web:…/toggle-watched/model/watched-list.ts`).
  - `MAX_PAGES = 10`, `nextSearchPage(last: SearchMoviesResponse): number | undefined`, `uniqueMovies(pages: Array<SearchMoviesResponse>): Array<MovieShort>`.

- [ ] **Step 1: Install and configure Jest**

Get package approval (Global Constraints), then:

```bash
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage @tanstack/react-query
npx expo install jest jest-expo -- --save-dev
```

In `package.json` add `"test": "jest"` and:

```json
"jest": {
  "preset": "jest-expo",
  "moduleNameMapper": {
    "^@/assets/(.*)$": "<rootDir>/assets/$1",
    "^@/(.*)$": "<rootDir>/src/$1"
  }
}
```

Tests import `describe/it/expect/jest` from `@jest/globals` (no `@types/jest`). `.gitignore`: keep `.env` and restore `.env*.local`. `.env.example`: the four names from Global Constraints, empty values.

- [ ] **Step 2: Implement the modules listed in Produces**

Copied files keep their web bodies. `formatDay` uses `Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })` on `new Date(`${isoDay}T00:00:00Z`)`. `toIsoDay` pads `getFullYear/getMonth()+1/getDate`.

- [ ] **Step 3: Write the test** (Review Focus #2)

```ts
// date.test.ts
expect(toIsoDay(new Date(2026, 2, 10, 23, 30))).toBe('2026-03-10');
expect(toIsoDay(new Date(2026, 0, 5, 0, 5))).toBe('2026-01-05');
```

- [ ] **Step 4: Run `npm test`, `npm run lint`, `npx tsc --noEmit` — expect all PASS**

- [ ] **Step 5: Commit** — `git add -A && git commit -m "feat: port domain logic and add jest"`

---

### Task 2: Server API routes — auth check, TMDB proxy, `POST /api/watched`

**Files:**

- Create: `src/server/env.ts`, `auth.ts`, `tmdb.ts`, `movie-handlers.ts`, `watched-handlers.ts`; `src/app/api/movies/search+api.ts`, `src/app/api/movies/[id]+api.ts`, `src/app/api/watched+api.ts`
- Test: `src/server/movie-handlers.test.ts`, `src/server/watched-handlers.test.ts`

**Interfaces:**

- Consumes (Task 1): `isValidTmdbId`, `parseMovieId`, `MAX_QUERY_LENGTH`, `MovieDetails`, `SearchMoviesResponse`, `parseAddWatchedInput`, `WatchedMovie`.
- Produces:
  - `env.ts`: `getSupabaseEnv(): { url: string; publishableKey: string }`, `getTmdbApiKey(): string`, `getTmdbBaseUrl(): string` — read per call, throw `Missing env variable: X` (port `web:src/shared/config/env.server.ts`, new names).
  - `auth.ts`: `jsonError(status: number, error: string): Response` → `Response.json({ error }, { status })` (lives here because every handler imports `auth.ts` anyway). `requireUser(request: Request): Promise<{ supabase: SupabaseClient; user: User } | Response>` — reads `Authorization: Bearer <token>`, `createClient(url, key, { global: { headers: { Authorization } }, auth: { persistSession: false, autoRefreshToken: false } })`, `auth.getUser(token)`; no/invalid token → `jsonError(401, 'Unauthorized')`. The returned client runs queries as the user, so RLS applies.
  - `tmdb.ts`: `TmdbError`, `tmdbGet<T>()`, `fetchSearchMovies(query, page)`, `fetchMovie(id): Promise<MovieDetails | null>` (port `web:src/shared/api/tmdb-client.server.ts` + `web:src/entities/movie/api/tmdb.server.ts` unchanged).
  - `handleSearch(request: Request): Promise<Response>` — `GET /api/movies/search?q=&page=` (page defaults to 1). 401 · 400 `Invalid query` (empty after trim or > 100) · 400 `Invalid page` (not integer 1–500) · 502 `Movie service unavailable` · 200 `SearchMoviesResponse`.
  - `handleMovie(request: Request, rawId: string): Promise<Response>` — 401 · 400 `Invalid movie id` (via `parseMovieId`) · 404 `Movie not found` · 502 `Movie service unavailable` · 200 `MovieDetails`.
  - `handleAddWatched(request: Request): Promise<Response>` — body `AddWatchedInput` JSON. Responses: 401 · 400 `Invalid input` (body not JSON) or the `parseAddWatchedInput` message · 404 `Movie not found` · 409 `Already in your watched list` (Postgres `23505`) · 500 `Could not save. Try again.` (TMDB throw or other insert error) · 201 `{ movie: WatchedMovie }`. Insert is the web's exact row (`web:src/features/toggle-watched/api/watched-actions.ts` `addWatchedFn`): `tmdb_id, title, poster_path, release_date || null, vote_average` from TMDB + `my_rating, watched_at` from input, `.select('*').single()`.
  - Route files only delegate: `export function GET(request: Request) { return handleSearch(request); }` · `export function GET(request: Request, { id }: Record<string, string>) { return handleMovie(request, id); }` · `export function POST(request: Request) { return handleAddWatched(request); }`.

- [ ] **Step 1: Implement the files listed in Produces** (handlers wrap TMDB calls in `try/catch` → 502 / 500; no `console`)

- [ ] **Step 2: Write the tests** (TMDB key protection + Review Focus #3, #4)

Both files start with `/** @jest-environment node */`. Mock Supabase (`jest.mock` factory variables must be prefixed `mock`) and `global.fetch`; set `process.env` in `beforeEach`.

```ts
// movie-handlers.test.ts
const mockGetUser = jest.fn();
jest.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { getUser: mockGetUser } }) }));
const req = (url: string, token: string | null = 't') =>
  new Request(`http://x${url}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
// beforeEach: mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } }); fetch → 200 { page: 1, results: [], total_pages: 1, total_results: 0 }

it('401 without a token', ...)                 // handleSearch(req('/api/movies/search?q=a', null)) → 401, fetch not called
it('401 when Supabase rejects the token', ...)  // mockGetUser → { data: { user: null } } → 401, fetch not called
it('502 when TMDB fails', ...)                  // fetch → 500 → 502 { error: 'Movie service unavailable' }

// watched-handlers.test.ts — mock client also exposes from().insert().select().single() returning mockInsertResult
it('401 without a token'); // insert not called
it('inserts TMDB snapshot, ignores client title'); // body { tmdbId: 550, watchedAt: '2026-03-10', myRating: 8, title: 'Hacked' }
// → insert called with { tmdb_id: 550, title: 'Fight Club', poster_path: '/a.jpg', release_date: '1999-10-15', vote_average: 8.4, my_rating: 8, watched_at: '2026-03-10' }; 201 { movie: row }
it('409 Already in your watched list on 23505');
```

- [ ] **Step 3: Run tests, lint, tsc — expect PASS**
- [ ] **Step 4: Smoke-test** — `npx expo start`, then `curl -i 'http://localhost:8081/api/movies/search?q=dune'` → `401`. With a real access token: `200` JSON. Also check by hand: `q=` blank → `400 Invalid query`, `page=501` → `400 Invalid page`, `/api/movies/abc` → `400`, `/api/movies/999999999` → `404`, `POST /api/watched` with body `not json` → `400 Invalid input`.
- [ ] **Step 5: Commit** — `git commit -m "feat: add TMDB proxy and watched API routes"`

---

### Task 3: Client data layer and auth logic

**Files:**

- Create: `src/shared/config/env.ts`, `src/shared/lib/supabase.ts`, `src/shared/api/api-fetch.ts`, `src/shared/api/query-client.ts`, `src/features/auth/model/credentials.ts`, `src/features/auth/api/auth.ts`, `src/features/auth/model/session.tsx`
- Test: `src/shared/api/api-fetch.test.ts`, `src/shared/api/query-client.test.ts`, `src/features/auth/api/auth.test.ts`

**Interfaces:**

- Consumes: nothing from earlier tasks except types.
- Produces:
  - `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (`process.env.EXPO_PUBLIC_…`, throw `Missing env variable: X` if empty).
  - `supabase` — `createClient(…, { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } })`; module also registers `AppState.addEventListener('change', s => s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh())`.
  - `class ApiError extends Error { constructor(readonly status: number, message: string) }` · `apiFetch<T>(path: \`/api/${string}\`, init?: RequestInit): Promise<T>`— token from`supabase.auth.getSession()`**on every call**, sets`Authorization`+`Content-Type: application/json`; non-ok → `ApiError(status, body.error ?? 'Something went wrong. Try again.')`. Relative path: Expo Router resolves it against the dev server in development and against the `origin` set in Task 9 in production.
  - `createQueryClient(onUnauthorized: () => void): QueryClient` — `QueryCache` and `MutationCache` `onError`: `ApiError` with status 401 → `onUnauthorized()`. Default `retry`: no retry for `ApiError` 4xx, else up to 2.
  - `Credentials = { email: string; password: string }` · `AuthResult = { error: string | null; message: string | null; goToLogin?: boolean }` · `readCredentials(input: Credentials): Credentials | string` (port web) · `MIN_PASSWORD_LENGTH = 8`.
  - `login(c: Credentials): Promise<AuthResult>` · `register(c: Credentials): Promise<AuthResult>` · `logout(queryClient: QueryClient): Promise<void>` — same branches and messages as `web:src/features/auth/api/auth.ts`; `register` with a session calls `signOut({ scope: 'local' })` and returns `goToLogin: true`; `logout` calls `signOut()` then `queryClient.clear()`, throws `Error('Could not log out. Try again.')` on Supabase error.
  - `SessionProvider({ children })`, `useSession(): { session: Session | null; isLoading: boolean }` — initial `getSession()`, then `onAuthStateChange`.

- [ ] **Step 1: Implement the modules in Produces**

- [ ] **Step 2: Write the tests** (mock `@/shared/lib/supabase` with `jest.mock`; Review Focus #1, #4, #5)

```ts
// api-fetch.test.ts
it('sends the current token'); // getSession → token 'a' then 'b'; two calls → headers Bearer a, Bearer b
it('throws ApiError with server message'); // fetch 409 { error: 'Already in your watched list' } → ApiError { status: 409, message: same }

// query-client.test.ts
it('calls onUnauthorized on ApiError 401'); // client.fetchQuery({ queryKey: ['x'], queryFn: () => Promise.reject(new ApiError(401, 'x')) }).catch(() => {}) → spy called once
it('ignores other errors'); // ApiError(500) → spy not called

// auth.test.ts
it('logout clears the query cache'); // setQueryData(['watched'], [1]); await logout(qc) → getQueryData undefined
```

- [ ] **Step 3: Run tests, lint, tsc — expect PASS**
- [ ] **Step 4: Commit** — `git commit -m "feat: add supabase client, api fetch and auth logic"`

---

### Task 4: Navigation shell and auth screens

**Files:**

- Modify: `src/app/_layout.tsx`; delete `src/app/index.tsx`
- Create: `src/app/(auth)/_layout.tsx`, `login.tsx`, `register.tsx`; `src/app/(tabs)/_layout.tsx`; placeholder `src/app/(tabs)/movies/index.tsx`, `src/app/(tabs)/search/index.tsx`; `src/features/auth/ui/auth-form.tsx`, `logout-button.tsx`

**Interfaces:**

- Consumes: `supabase`, `createQueryClient`, `SessionProvider`, `useSession`, `login`, `register`, `logout`, `MIN_PASSWORD_LENGTH` (Task 3).
- Produces:
  - Root layout: `SplashScreen.preventAutoHideAsync()` at module load, `hideAsync()` once `isLoading` is false. `QueryClientProvider` with `createQueryClient(() => void supabase.auth.signOut({ scope: 'local' }))` (created once with `useState`). `<Stack>` with `<Stack.Protected guard={session !== null}>` around `(tabs)`, `movie/[id]`, `mark-watched/[id]` (`presentation: 'formSheet'`, `sheetAllowedDetents: [0.6]`, `title: 'Mark as watched'`), and `<Stack.Protected guard={session === null}>` around `(auth)`. `(tabs)` has `headerShown: false`.
  - `(tabs)/_layout.tsx`: `NativeTabs` from `expo-router/native-tabs` — triggers `movies` (label `Movies`, SF `film`, Material `movie`) and `search` (label `Search`, SF `magnifyingglass`, Material `search`; iOS `role: 'search'`).
  - `AuthForm` props match `web:src/features/auth/ui/auth-form.tsx` except `alternate.href: '/login' | '/register'` and `onSuccess(result: AuthResult)`. RN `TextInput`s (`autoComplete='email'`/`'current-password'|'new-password'`, `keyboardType='email-address'`, `autoCapitalize='none'`, `secureTextEntry`), inside `KeyboardAvoidingView` + `ScrollView keyboardShouldPersistTaps='handled'`. Errors in red text, messages in secondary text. Fields clear only on a success message.
  - Login success: nothing to do — the session change flips `Stack.Protected`. Register success with `goToLogin`: `router.replace('/login')` and show the message with `Alert.alert`.
  - `LogoutButton`: header button `Log out`; disabled while pending; error → `Alert.alert('Could not log out. Try again.')`.

- [ ] **Step 1: Build the layouts and screens above**
- [ ] **Step 2: Run lint and tsc** — start `npx expo start` once first so typed routes regenerate.
- [ ] **Step 3: Manual run on iOS simulator (`npm run ios`). Expected:**
  - Fresh install → Log in screen. Wrong password → `Invalid email or password`. Blank email → `Email is required`.
  - Register with 7-char password → `Password must be at least 8 characters`.
  - Register a new account → `Account created. Please log in.` (or `Check your email…` if confirmation is on) and back on Log in.
  - Valid login → tab bar with Movies and Search. Kill and relaunch app → still signed in, no login flash (splash covers loading).
  - Dark mode toggle → text readable on both screens.
  - No `URL`/`URLSearchParams` error in the Metro log (Review Focus #6).
- [ ] **Step 4: Commit** — `git commit -m "feat: add auth screens and tab navigation"`

---

### Task 5: My movies tab

**Files:**

- Create: `src/shared/ui/theme.ts`, `src/shared/ui/query-states.tsx`, `src/entities/watched/api/watched-queries.ts`, `src/entities/watched/ui/watched-info.tsx`, `src/entities/movie/ui/movie-card.tsx`, `src/app/(tabs)/movies/_layout.tsx`
- Modify: `src/app/(tabs)/movies/index.tsx`

**Interfaces:**

- Consumes: `supabase` (Task 3), `LogoutButton` (Task 4), `WatchedMovie`, `tmdbImageUrl`, `releaseYear`, `formatDay` (Task 1).
- Produces:
  - `useThemeColors(): { text: string; secondaryText: string; background: string; card: string; border: string; tint: string; destructive: string }` from `useColorScheme()`.
  - `query-states.tsx`: `LoadingView()`, `ErrorView({ onRetry }: { onRetry: () => void })` (copy: `Something went wrong` / `Please try again.` / `Try again`), `NotFoundView()` (copy: `Page not found` / `This page or movie doesn't exist.` / `Go to my movies` → `router.replace('/movies')`). `NotFoundView` is the single not-found UI, reused by `movie/[id].tsx` and `+not-found.tsx` in Task 7.
  - `watchedKeys = { all: ['watched'] as const }` · `fetchWatchedList(): Promise<Array<WatchedMovie>>` (order per Global Constraints; Supabase error → `Error('Could not load your movies')`) · `watchedListQueryOptions()`.
  - `WatchedInfo({ myRating, watchedAt })` — the two Info lines from Global Constraints.
  - `MovieCard(props)` — same props as `web:src/entities/movie/ui/movie-card.tsx` minus `eager`. Whole card is a `Link` to `/movie/[id]` (`asChild` + `Pressable`); `expo-image` poster `w342`, aspect 2:3, `transition={300}`, a plain `card`-colored box when there is no poster; TMDB badge `TMDB {x.x}` only when `voteAverage` is truthy; `action` rendered outside the link.
  - Movies stack: header title `My movies`, large title on iOS, `headerRight: LogoutButton`.
  - Screen: `FlatList numColumns={2}` of `MovieCard` + `WatchedInfo` details, header line `My movies ({n})`; pull-to-refresh → `refetch()`; empty state text + `Find a movie` button → `router.navigate('/search')`; loading/error via `LoadingView`/`ErrorView`.

- [ ] **Step 1: Implement the modules and screen**
- [ ] **Step 2: Run lint and tsc — expect PASS**
- [ ] **Step 3: Manual run (iOS) — expected:** an account with rows from the web app shows the same movies in the same order (newest `watched_at` first) with rating and date (`10 Mar 2026` format); an empty account shows the empty state; pull-to-refresh works; airplane mode + refresh → error view, Try again recovers.
- [ ] **Step 4: Commit** — `git commit -m "feat: add my movies tab"`

---

### Task 6: Search tab

**Files:**

- Create: `src/shared/lib/use-debounced-value.ts`, `src/entities/movie/api/movie-queries.ts` (`movieKeys` only), `src/features/search-movies/api/search-query.ts`, `src/app/(tabs)/search/_layout.tsx`
- Modify: `src/app/(tabs)/search/index.tsx`

**Interfaces:**

- Consumes: `apiFetch` (Task 3), `nextSearchPage`, `uniqueMovies`, `MAX_QUERY_LENGTH` (Task 1), `MovieCard`, `watchedListQueryOptions`, `LoadingView`, `ErrorView` (Task 5), `WatchedButton` (Task 8 — until then render nothing in `action`).
- Produces:
  - `useDebouncedValue<T>(value: T, delayMs: number): T`.
  - `movieKeys = { all: ['movies'], detail: (id) => [...], search: (query) => [...] }` (copy web) — **defined here** in `src/entities/movie/api/movie-queries.ts`, Task 7 adds `movieQueryOptions` to the same file.
  - `searchMoviesQueryOptions(query: string)` — `infiniteQueryOptions`, `queryFn` = `apiFetch<SearchMoviesResponse>(\`/api/movies/search?q=${encodeURIComponent(query)}&page=${pageParam}\`)`, `initialPageParam: 1`, `getNextPageParam: nextSearchPage`, `staleTime` 1 h.
  - Search stack: `headerSearchBarOptions` (`placeholder: 'Search movies…'`, `autoCapitalize: 'none'`, `onChangeText` → state sliced to `MAX_QUERY_LENGTH`), title `Search`.
  - Screen: query = `useDebouncedValue(text.trim(), 400)`; empty query → `Type a movie title to search.`; results `FlatList numColumns={2}` with watched ids from the cached watched list; `onEndReached` → `fetchNextPage()` when `hasNextPage && !isFetchingNextPage`; footer = spinner while fetching next page + attribution line; no results → `No movies found for "{query}".`

- [ ] **Step 1: Implement**
- [ ] **Step 2: Run lint and tsc — expect PASS**
- [ ] **Step 3: Manual run (iOS) — expected:** typing `dune` shows results after a short pause; `star wars` (with a space) returns results; scrolling down loads more until 10 pages, no duplicate cards; clearing shows the hint; `zzzzqqq` shows the no-results line; airplane mode → error view.
- [ ] **Step 4: Commit** — `git commit -m "feat: add search tab"`

---

### Task 7: Movie details screen and not-found route

**Files:**

- Modify: `src/entities/movie/api/movie-queries.ts`
- Create: `src/app/movie/[id].tsx`, `src/app/+not-found.tsx`

**Interfaces:**

- Consumes: `apiFetch`, `ApiError` (Task 3), `parseMovieId`, `formatRuntime`, `releaseYear`, `tmdbImageUrl` (Task 1), `watchedListQueryOptions`, `WatchedInfo`, `LoadingView`, `ErrorView`, `NotFoundView`, `useThemeColors` (Task 5), `WatchedButton` (Task 8 — until then render nothing in its place).
- Produces:
  - `movieQueryOptions(id: number)` — `queryKey: movieKeys.detail(id)`, `queryFn` returns `apiFetch<MovieDetails>(\`/api/movies/${id}\`)`but **resolves`null`on`ApiError`404** (other errors rethrow),`staleTime` 24 h.
  - Screen: `useLocalSearchParams<{ id: string }>()` → `parseMovieId`; invalid id or `null` movie → `NotFoundView`. Otherwise `ScrollView`: backdrop `w1280` (if any), poster `w500` beside title + `{year} · {runtime}`, `WatchedButton`, genre chips, `TMDB rating: x.x`, `WatchedInfo` when watched, overview. `Stack.Screen options={{ title: movie.title }}`.
  - `+not-found.tsx`: renders `NotFoundView`, nothing else.

- [ ] **Step 1: Implement**
- [ ] **Step 2: Run lint and tsc — expect PASS**
- [ ] **Step 3: Manual run (iOS) — expected:** tap a card in either tab → details pushes with back gesture; runtime shows like `2h 22m`; `npx uri-scheme open watchedmoviesmobile://movie/999999999 --ios` → not-found view (not the error view); `…/movie/abc` → not-found view; `…/nope` → not-found view, `Go to my movies` opens the Movies tab; airplane mode on a fresh movie → error view with Try again.
- [ ] **Step 4: Commit** — `git commit -m "feat: add movie details screen and not-found route"`

---

### Task 8: Mark as watched and remove

**Files:**

- Create: `src/features/toggle-watched/api/watched-actions.ts`, `model/use-watched-mutations.ts`, `ui/watched-button.tsx`, `ui/rating-picker.tsx`; `src/app/mark-watched/[id].tsx`
- Modify: `src/app/(tabs)/search/index.tsx`, `src/app/movie/[id].tsx` (render `WatchedButton`)

**Interfaces:**

- Consumes: `apiFetch` (Task 3), `supabase` (Task 3), `insertWatched`, `removeWatched`, `toIsoDay`, `AddWatchedInput` (Task 1), `watchedKeys` (Task 5).
- Produces:
  - `addWatched(input: AddWatchedInput): Promise<WatchedMovie>` — `apiFetch<{ movie: WatchedMovie }>('/api/watched', { method: 'POST', body: JSON.stringify(input) })` → `.movie`.
  - `deleteWatched(tmdbId: number): Promise<void>` — `supabase.from('watched_movies').delete().eq('tmdb_id', tmdbId)`; error → `Error('Could not remove. Try again.')`.
  - `useAddWatched()`, `useRemoveWatched()` — on success `setQueryData(watchedKeys.all, list => list ? insertWatched(list, movie) : list)` / `removeWatched(list, tmdbId)` (port `web:…/use-watched-mutations.ts`).
  - `WatchedButton({ tmdbId, movieTitle, isWatched })` — not watched: `@expo/ui` `Button` `Mark as watched` → `router.push({ pathname: '/mark-watched/[id]', params: { id: String(tmdbId), title: movieTitle } })`. Watched: `✓ Watched` label + `Remove` button (`Removing…` while pending) → `Alert.alert('Remove from watched?', 'Your watched date and rating for "{title}" will be deleted.', [Cancel, { text: 'Remove', style: 'destructive' }])`; failure → `Alert.alert(error.message)`.
  - `RatingPicker({ value, onChange })` — legend `My rating`, 1–10 in a 5×2 grid, pressing the selected value clears it (web behavior).
  - Sheet screen: title param as subtitle; `Watched on` with `DateTimePicker` from `@expo/ui/community/datetime-picker` (`value`, `maximumDate={today}`, `onValueChange`); `RatingPicker`; `Save` (`Saving…`, disabled while pending) → `mutate({ tmdbId, watchedAt: toIsoDay(date), myRating })` → success `router.back()`, error `Alert.alert(error.message)` (server copy arrives via `ApiError`, e.g. `Already in your watched list`). Invalid `id` param → `router.back()`.

- [ ] **Step 1: Implement**
- [ ] **Step 2: Run lint and tsc — expect PASS**
- [ ] **Step 3: Manual run (iOS) — expected:** Search → Mark as watched → sheet → pick yesterday + rating 8 → Save → sheet closes, card shows `✓ Watched`, Movies tab shows it on top **without** a reload. Save with no rating → `My rating: —`. Tap the selected rating again → it clears. Future dates can't be picked. Mark the same movie on the web app, then Save on the phone → `Already in your watched list`. Remove → confirm → disappears from both tabs; airplane mode + Remove → `Could not remove. Try again.`. The row is visible on the web app with the same date and rating.
- [ ] **Step 4: Commit** — `git commit -m "feat: mark and remove watched movies"`

---

### Task 9: Deploy API, Android pass, docs

**Files:**

- Modify: `app.json` (`expo-router` plugin `origin`), `README.md`, `CLAUDE.md` (architecture section)

**Interfaces:**

- Consumes: everything above.
- Produces: deployed API on EAS Hosting; release builds call it.

- [ ] **Step 1: Deploy (needs the user's `eas login` — manual):**

```bash
npx eas-cli@latest init                      # once: links the project
npx eas-cli@latest env:create --name TMDB_API_KEY --environment production --visibility secret
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --environment production
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --environment production
npx expo export --platform web && npx eas-cli@latest deploy --prod
```

Expected: a `https://<name>.expo.app` URL; `curl -i https://<name>.expo.app/api/movies/search?q=a` → `401`.

- [ ] **Step 2: Set the origin** — in `app.json` replace `"expo-router"` with `["expo-router", { "origin": "https://<name>.expo.app" }]`.
- [ ] **Step 3: Verify a release-mode run on iOS** — `npx expo run:ios --configuration Release` (or a preview EAS build) with the Mac's dev server stopped → search and Mark as watched work. Review Focus #1: sign in on the phone, then log out on the web app with the same account (Supabase's default `signOut()` revokes all sessions), then search on the phone → lands on Log in, no endless error.
- [ ] **Step 4: Full Android pass** (`npm run android`, emulator or device) — repeat the manual-run checks of Tasks 4–8, focusing on the Android-specific parts: `NativeTabs` with Material icons, `formSheet` presentation, `DateTimePicker`, keyboard over the auth form, dark mode, and no `URL`/`URLSearchParams` error in the Metro log (Review Focus #6).
- [ ] **Step 5: Docs** — README: what the app does, env vars, `npm test` (what the tests cover — see Testing Strategy), deploy commands; CLAUDE.md architecture: API routes in `src/server/`, Supabase direct for list/delete, no tests under `src/app/`, tests only for the cases in Testing Strategy.
- [ ] **Step 6: Run `npm test`, lint, tsc, `npm run format:check` — expect PASS**
- [ ] **Step 7: Commit** — `git commit -m "feat: add deploy config and docs"`
