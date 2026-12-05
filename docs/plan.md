# Watched Movies Mobile — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the Watched Movies web app (https://github.com/kalgo4444/watched-movies) as a native iOS/Android Expo app with the same features: email/password auth, TMDB search, movie details, mark as watched (date + optional 1–10 rating), list and remove watched movies.

**Architecture:** Screens are native (Expo Router `NativeTabs` + `Stack`, `@expo/ui` controls), not a webview. The TMDB key stays secret in **Expo Router API routes** (`src/app/api/**+api.ts`) that verify the caller's Supabase access token sent as `Authorization: Bearer <token>`; they replace the web app's server functions. The app talks to Supabase directly for auth (session in AsyncStorage) and for reading/deleting its own `watched_movies` rows (RLS already scopes them); adding a row goes through `POST /api/watched` so the movie snapshot comes from TMDB, never from the client — same as the web app.

**Tech Stack:** Expo SDK 58, Expo Router (typed routes, API routes), React 19 + React Compiler, `@expo/ui`, `expo-image`, `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, `@tanstack/react-query`, Jest (`jest-expo`).

**Spec:** The web app itself — https://github.com/kalgo4444/watched-movies (README "What it can do", `src/` behavior, `supabase/schema.sql`). Values and copy the port must keep are copied into Global Constraints below; the web files to port from are named in each task as `web:<path>`.

## Global Constraints

- **New packages (approve before Task 1):** `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, `@tanstack/react-query`; dev: `jest`, `jest-expo`. Nothing else. No `date-fns`, no `react-native-url-polyfill` unless Review Focus #6 fires (ask first).
- Install native-facing packages with `npx expo install …`, dev ones with `npx expo install jest jest-expo -- --save-dev`.
- Reuse the web app's Supabase project. `supabase/schema.sql` is unchanged — no DB migration. Table name `watched_movies`.
- Env (`.env`, never committed): `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (client + server), `TMDB_API_KEY` (server only — v4 Read Access Token sent as Bearer, **never** `EXPO_PUBLIC_`). Optional `TMDB_BASE_URL` (default `https://api.themoviedb.org/3`). Client code must read env as literal `process.env.EXPO_PUBLIC_X` (Expo inlines only static access).
- Limits: `MIN_PASSWORD_LENGTH = 8`, `MAX_QUERY_LENGTH = 100`, `MAX_TMDB_PAGE = 500`, search `MAX_PAGES = 10`, search debounce `400` ms, TMDB timeout `10_000` ms, movie details `staleTime` 24 h, search `staleTime` 1 h, Postgres int max `2_147_483_647`.
- Watched list order: `watched_at` desc, then `created_at` desc.
- TMDB images: `https://image.tmdb.org/t/p/{size}{path}`; card poster `w342`, details poster `w500`, backdrop `w1280`.
- Lint rules (oxlint, all errors): no `any`, no `console`, no non-null `!`, no unsafe `as`, no floating promises. Run `npm run lint`, `npx tsc --noEmit`, `npm test` after each task. Prettier: tabs, single quotes.
- React Compiler is on: no `useMemo`/`useCallback`/`memo`.
- Every screen works in light and dark mode (use `useThemeColors()` from Task 6 or `@expo/ui`, never hard-coded black/white).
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

1. **Session expires while the app is backgrounded** (>1 h): the next API call must use a refreshed token, and a 401 must land the user on Log in, not on an endless error. → Task 4 tests `apiFetch` reads the token per call and `createQueryClient` calls `onUnauthorized` on `ApiError(401)`.
2. **Watched date picked late at night in UTC+X**: `2026-03-10 23:30` local must save as `2026-03-10`, not the UTC day. → Task 1 tests `toIsoDay` uses local date parts.
3. **TMDB down or slow**: search/details show the error view with Try again, never an endless spinner; the API returns `502` instead of crashing. → Task 2 tests TMDB 500 → 502.
4. **Double-tapping Save / saving an already-watched movie**: the user sees `Already in your watched list`, not a generic error. → Task 3 tests Postgres `23505` → `409`.
5. **Logging out and in as another user**: no previous user's list or marks are visible. → Task 4 tests `logout()` clears the query cache.
6. **Supabase on Hermes**: if any Supabase call throws about `URL`/`URLSearchParams` not implemented, stop and ask to add `react-native-url-polyfill` (import `react-native-url-polyfill/auto` first in `src/shared/lib/supabase.ts`). Checked by the manual run in Task 5.

---

## File Structure

```
src/
  app/                                  routes only
    _layout.tsx                         providers, splash, Stack.Protected auth gate
    +not-found.tsx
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
    env.ts  http.ts  auth.ts  tmdb.ts  movie-handlers.ts  watched-handlers.ts
  shared/
    config/env.ts                       client EXPO_PUBLIC_* values
    lib/supabase.ts  lib/date.ts  lib/use-debounced-value.ts
    api/api-fetch.ts  api/query-client.ts
    ui/theme.ts  ui/query-states.tsx
  entities/
    movie/model/{types,tmdb-id,max-query-length,movie-id}.ts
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

Tests sit next to the file they test as `*.test.ts` (never under `src/app/`).

---

### Task 1: Test runner, env, and ported domain logic

**Files:**

- Modify: `package.json` (deps, `"test": "jest"`, jest config), `.gitignore`, `.env.example`
- Create: `src/entities/movie/model/types.ts`, `tmdb-id.ts`, `max-query-length.ts`, `movie-id.ts`; `src/entities/movie/lib/image-url.ts`, `release-year.ts`, `runtime.ts`; `src/entities/watched/model/types.ts`; `src/shared/lib/date.ts`; `src/features/toggle-watched/model/input.ts`, `watched-list.ts`; `src/features/search-movies/model/pages.ts`
- Test: a `*.test.ts` beside `movie-id.ts`, `runtime.ts`, `date.ts`, `input.ts`, `watched-list.ts`, `pages.ts`

**Interfaces:**

- Consumes: nothing.
- Produces:
  - Types `MovieShort`, `Genre`, `MovieDetails`, `SearchMoviesResponse` (copy `web:src/entities/movie/model/types.ts`), `WatchedMovie` (copy `web:src/entities/watched/model/types.ts`).
  - `isValidTmdbId(id: unknown): id is number` · `MAX_QUERY_LENGTH = 100` · `parseMovieId(raw: string): number | null` (copy `web:src/pages/movie-details/model/movie-id.ts`).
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

- [ ] **Step 2: Write the failing tests**

Port `web:src/features/toggle-watched/model/input.test.ts` and `web:…/watched-list.test.ts` verbatim, swapping `vi` → `jest` (`jest.useFakeTimers({ now: new Date('2026-03-15T12:00:00Z') })`). New tests:

```ts
// movie-id.test.ts
expect(parseMovieId('550')).toBe(550);
it.each(['0', '-1', '1e3', '0x10', ' 5', '5.0', '', '2147483648'])(
	'rejects %s',
	raw => expect(parseMovieId(raw)).toBeNull(),
);

// runtime.test.ts
expect(formatRuntime(142)).toBe('2h 22m');
expect(formatRuntime(45)).toBe('45m');
expect(formatRuntime(120)).toBe('2h 0m');
expect(formatRuntime(0)).toBeNull();
expect(formatRuntime(null)).toBeNull();

// date.test.ts
expect(toIsoDay(new Date(2026, 2, 10, 23, 30))).toBe('2026-03-10');
expect(toIsoDay(new Date(2026, 0, 5, 0, 5))).toBe('2026-01-05');
expect(formatDay('2026-03-10')).toBe('10 Mar 2026');

// pages.test.ts
const page = (
	n: number,
	total: number,
	ids: number[],
): SearchMoviesResponse => ({
	page: n,
	total_pages: total,
	total_results: ids.length,
	results: ids.map(id => ({
		id,
		title: `M${id}`,
		poster_path: null,
		release_date: '',
		vote_average: 0,
	})),
});
expect(nextSearchPage(page(1, 3, [1]))).toBe(2);
expect(nextSearchPage(page(3, 3, [1]))).toBeUndefined();
expect(nextSearchPage(page(10, 50, [1]))).toBeUndefined(); // MAX_PAGES
expect(
	uniqueMovies([page(1, 2, [1, 2]), page(2, 2, [2, 3])]).map(m => m.id),
).toEqual([1, 2, 3]);
```

- [ ] **Step 3: Run tests — expect FAIL** (`npm test`: modules not found)

- [ ] **Step 4: Implement the modules listed in Produces**

Copied files keep their web bodies. `formatDay` uses `Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })` on `new Date(`${isoDay}T00:00:00Z`)`. `toIsoDay` pads `getFullYear/getMonth()+1/getDate`.

- [ ] **Step 5: Run `npm test`, `npm run lint`, `npx tsc --noEmit` — expect all PASS**

- [ ] **Step 6: Commit** — `git add -A && git commit -m "feat: port domain logic and add jest"`

---

### Task 2: Server — auth check and TMDB proxy routes

**Files:**

- Create: `src/server/env.ts`, `http.ts`, `auth.ts`, `tmdb.ts`, `movie-handlers.ts`; `src/app/api/movies/search+api.ts`, `src/app/api/movies/[id]+api.ts`
- Test: `src/server/movie-handlers.test.ts`

**Interfaces:**

- Consumes (Task 1): `isValidTmdbId`, `parseMovieId`, `MAX_QUERY_LENGTH`, `MovieDetails`, `SearchMoviesResponse`.
- Produces:
  - `getSupabaseEnv(): { url: string; publishableKey: string }`, `getTmdbApiKey(): string`, `getTmdbBaseUrl(): string` — read per call, throw `Missing env variable: X` (port `web:src/shared/config/env.server.ts`, new names).
  - `jsonError(status: number, error: string): Response` → `Response.json({ error }, { status })`.
  - `requireUser(request: Request): Promise<{ supabase: SupabaseClient; user: User } | Response>` — reads `Authorization: Bearer <token>`, `createClient(url, key, { global: { headers: { Authorization } }, auth: { persistSession: false, autoRefreshToken: false } })`, `auth.getUser(token)`; no/invalid token → `jsonError(401, 'Unauthorized')`. The returned client runs queries as the user, so RLS applies.
  - `TmdbError`, `tmdbGet<T>()`, `fetchSearchMovies(query, page)`, `fetchMovie(id): Promise<MovieDetails | null>` (port `web:src/shared/api/tmdb-client.server.ts` + `web:src/entities/movie/api/tmdb.server.ts` unchanged).
  - `handleSearch(request: Request): Promise<Response>` — `GET /api/movies/search?q=&page=` (page defaults to 1). 401 · 400 `Invalid query` (empty after trim or > 100) · 400 `Invalid page` (not integer 1–500) · 502 `Movie service unavailable` · 200 `SearchMoviesResponse`.
  - `handleMovie(request: Request, rawId: string): Promise<Response>` — 401 · 400 `Invalid movie id` (via `parseMovieId`) · 404 `Movie not found` · 502 `Movie service unavailable` · 200 `MovieDetails`.
  - Route files: `export function GET(request: Request) { return handleSearch(request); }` and `export function GET(request: Request, { id }: Record<string, string>) { return handleMovie(request, id); }`.

- [ ] **Step 1: Write the failing tests**

File starts with `/** @jest-environment node */`. Mock Supabase (`jest.mock` factory variables must be prefixed `mock`) and `global.fetch`; set `process.env` in `beforeEach`.

```ts
const mockGetUser = jest.fn();
jest.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { getUser: mockGetUser } }) }));
const req = (url: string, token: string | null = 't') =>
  new Request(`http://x${url}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
// beforeEach: mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } }); fetch → 200 { page: 1, results: [], total_pages: 1, total_results: 0 }

it('401 without a token', ...)                 // handleSearch(req('/api/movies/search?q=a', null)) → 401, fetch not called
it('401 when Supabase rejects the token', ...)  // mockGetUser → { data: { user: null } } → 401
it('400 for blank or too long query', ...)      // q='  ' and q='a'.repeat(101) → 400 { error: 'Invalid query' }
it('400 for page 0, 1.5, 501', ...)             // → { error: 'Invalid page' }
it('proxies trimmed query to TMDB', ...)        // q='  dune ' page=2 → fetch URL has query=dune&page=2&include_adult=false, header Authorization `Bearer ${TMDB_API_KEY}`; 200 body = TMDB body
it('502 when TMDB fails', ...)                  // fetch → 500 → 502 { error: 'Movie service unavailable' }
it('movie: 400 for "abc"', ...)
it('movie: 404 when TMDB 404', ...)             // → { error: 'Movie not found' }
it('movie: 200 with details', ...)
```

- [ ] **Step 2: Run `npm test -- src/server` — expect FAIL** (modules missing)
- [ ] **Step 3: Implement the files listed in Produces** (handlers wrap TMDB calls in `try/catch` → 502; no `console`)
- [ ] **Step 4: Run tests, lint, tsc — expect PASS**
- [ ] **Step 5: Smoke-test** — `npx expo start`, then `curl -i 'http://localhost:8081/api/movies/search?q=dune'` → `401`. With a real access token: `200` JSON.
- [ ] **Step 6: Commit** — `git commit -m "feat: add TMDB proxy API routes"`

---

### Task 3: Server — `POST /api/watched`

**Files:**

- Create: `src/server/watched-handlers.ts`, `src/app/api/watched+api.ts`
- Test: `src/server/watched-handlers.test.ts`

**Interfaces:**

- Consumes: `requireUser`, `jsonError`, `fetchMovie` (Task 2); `parseAddWatchedInput`, `WatchedMovie` (Task 1).
- Produces: `handleAddWatched(request: Request): Promise<Response>` — body `AddWatchedInput` JSON. Responses: 401 · 400 `Invalid input` (body not JSON) or the `parseAddWatchedInput` message · 404 `Movie not found` · 409 `Already in your watched list` (Postgres `23505`) · 500 `Could not save. Try again.` (TMDB throw or other insert error) · 201 `{ movie: WatchedMovie }`. Insert is the web's exact row (`web:src/features/toggle-watched/api/watched-actions.ts` `addWatchedFn`): `tmdb_id, title, poster_path, release_date || null, vote_average` from TMDB + `my_rating, watched_at` from input, `.select('*').single()`. Route file: `export function POST(request: Request) { return handleAddWatched(request); }`.

- [ ] **Step 1: Write the failing tests** (`@jest-environment node`; mock client exposes `auth.getUser` and `from().insert().select().single()` returning `mockInsertResult`)

```ts
it('400 Invalid input for non-JSON body');
it('400 Invalid date for "2026-02-30"');
it('404 when TMDB has no movie'); // fetch → 404
it('inserts TMDB snapshot, ignores client title'); // body { tmdbId: 550, watchedAt: '2026-03-10', myRating: 8, title: 'Hacked' }
// → insert called with { tmdb_id: 550, title: 'Fight Club', poster_path: '/a.jpg', release_date: '1999-10-15', vote_average: 8.4, my_rating: 8, watched_at: '2026-03-10' }; 201 { movie: row }
it('409 Already in your watched list on 23505');
it('500 Could not save. Try again. on other insert error');
it('500 when TMDB throws');
```

- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement `handleAddWatched`**
- [ ] **Step 4: Run tests, lint, tsc — expect PASS**
- [ ] **Step 5: Commit** — `git commit -m "feat: add watched movie API route"`

---

### Task 4: Client data layer and auth logic

**Files:**

- Create: `src/shared/config/env.ts`, `src/shared/lib/supabase.ts`, `src/shared/api/api-fetch.ts`, `src/shared/api/query-client.ts`, `src/features/auth/model/credentials.ts`, `src/features/auth/api/auth.ts`, `src/features/auth/model/session.tsx`
- Test: `src/shared/api/api-fetch.test.ts`, `src/shared/api/query-client.test.ts`, `src/features/auth/api/auth.test.ts`

**Interfaces:**

- Consumes: nothing from earlier tasks except types.
- Produces:
  - `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (`process.env.EXPO_PUBLIC_…`, throw `Missing env variable: X` if empty).
  - `supabase` — `createClient(…, { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } })`; module also registers `AppState.addEventListener('change', s => s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh())`.
  - `class ApiError extends Error { constructor(readonly status: number, message: string) }` · `apiFetch<T>(path: \`/api/${string}\`, init?: RequestInit): Promise<T>`— token from`supabase.auth.getSession()`**on every call**, sets`Authorization`+`Content-Type: application/json`; non-ok → `ApiError(status, body.error ?? 'Something went wrong. Try again.')`. Relative path: Expo Router resolves it against the dev server in development and against the `origin` set in Task 10 in production.
  - `createQueryClient(onUnauthorized: () => void): QueryClient` — `QueryCache` and `MutationCache` `onError`: `ApiError` with status 401 → `onUnauthorized()`. Default `retry`: no retry for `ApiError` 4xx, else up to 2.
  - `Credentials = { email: string; password: string }` · `AuthResult = { error: string | null; message: string | null; goToLogin?: boolean }` · `readCredentials(input: Credentials): Credentials | string` (port web) · `MIN_PASSWORD_LENGTH = 8`.
  - `login(c: Credentials): Promise<AuthResult>` · `register(c: Credentials): Promise<AuthResult>` · `logout(queryClient: QueryClient): Promise<void>` — same branches and messages as `web:src/features/auth/api/auth.ts`; `register` with a session calls `signOut({ scope: 'local' })` and returns `goToLogin: true`; `logout` calls `signOut()` then `queryClient.clear()`, throws `Error('Could not log out. Try again.')` on Supabase error.
  - `SessionProvider({ children })`, `useSession(): { session: Session | null; isLoading: boolean }` — initial `getSession()`, then `onAuthStateChange`.

- [ ] **Step 1: Write the failing tests** (mock `@/shared/lib/supabase` with `jest.mock`)

```ts
// api-fetch.test.ts
it('sends the current token'); // getSession → token 'a' then 'b'; two calls → headers Bearer a, Bearer b
it('throws ApiError with server message'); // fetch 409 { error: 'Already in your watched list' } → ApiError { status: 409, message: same }
it('falls back to generic message'); // fetch 500 non-JSON → message 'Something went wrong. Try again.'

// query-client.test.ts
it('calls onUnauthorized on ApiError 401'); // client.fetchQuery({ queryKey: ['x'], queryFn: () => Promise.reject(new ApiError(401, 'x')) }).catch(() => {}) → spy called once
it('ignores other errors'); // ApiError(500) → spy not called

// auth.test.ts
it('login: 429 → Too many attempts. Try again later.');
it('login: other error → Invalid email or password');
it('login: blank email → Email is required (no Supabase call)');
it('register: short password → Password must be at least 8 characters');
it('register: weak_password → Supabase message');
it(
	'register: no session → Check your email. If you already have an account, log in.',
);
it(
	'register: session → signOut({ scope: "local" }), Account created. Please log in., goToLogin true',
);
it('logout clears the query cache'); // setQueryData(['watched'], [1]); await logout(qc) → getQueryData undefined
```

- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement the modules in Produces**
- [ ] **Step 4: Run tests, lint, tsc — expect PASS**
- [ ] **Step 5: Commit** — `git commit -m "feat: add supabase client, api fetch and auth logic"`

---

### Task 5: Navigation shell and auth screens

**Files:**

- Modify: `src/app/_layout.tsx`; delete `src/app/index.tsx`
- Create: `src/app/(auth)/_layout.tsx`, `login.tsx`, `register.tsx`; `src/app/(tabs)/_layout.tsx`; placeholder `src/app/(tabs)/movies/index.tsx`, `src/app/(tabs)/search/index.tsx`; `src/features/auth/ui/auth-form.tsx`, `logout-button.tsx`

**Interfaces:**

- Consumes: `supabase`, `createQueryClient`, `SessionProvider`, `useSession`, `login`, `register`, `logout`, `MIN_PASSWORD_LENGTH` (Task 4).
- Produces:
  - Root layout: `SplashScreen.preventAutoHideAsync()` at module load, `hideAsync()` once `isLoading` is false. `QueryClientProvider` with `createQueryClient(() => void supabase.auth.signOut({ scope: 'local' }))` (created once with `useState`). `<Stack>` with `<Stack.Protected guard={session !== null}>` around `(tabs)`, `movie/[id]`, `mark-watched/[id]` (`presentation: 'formSheet'`, `sheetAllowedDetents: [0.6]`, `title: 'Mark as watched'`), and `<Stack.Protected guard={session === null}>` around `(auth)`. `(tabs)` has `headerShown: false`.
  - `(tabs)/_layout.tsx`: `NativeTabs` from `expo-router/native-tabs` — triggers `movies` (label `Movies`, SF `film`, Material `movie`) and `search` (label `Search`, SF `magnifyingglass`, Material `search`; iOS `role: 'search'`).
  - `AuthForm` props match `web:src/features/auth/ui/auth-form.tsx` except `alternate.href: '/login' | '/register'` and `onSuccess(result: AuthResult)`. RN `TextInput`s (`autoComplete='email'`/`'current-password'|'new-password'`, `keyboardType='email-address'`, `autoCapitalize='none'`, `secureTextEntry`), inside `KeyboardAvoidingView` + `ScrollView keyboardShouldPersistTaps='handled'`. Errors in red text, messages in secondary text. Fields clear only on a success message.
  - Login success: nothing to do — the session change flips `Stack.Protected`. Register success with `goToLogin`: `router.replace('/login')` and show the message with `Alert.alert`.
  - `LogoutButton`: header button `Log out`; disabled while pending; error → `Alert.alert('Could not log out. Try again.')`.

- [ ] **Step 1: Build the layouts and screens above**
- [ ] **Step 2: Run lint and tsc** — start `npx expo start` once first so typed routes regenerate.
- [ ] **Step 3: Manual run on iOS simulator (`npm run ios`) and Android (`npm run android`). Expected:**
  - Fresh install → Log in screen. Wrong password → `Invalid email or password`.
  - Register with 7-char password → `Password must be at least 8 characters`.
  - Valid login → tab bar with Movies and Search. Kill and relaunch app → still signed in, no login flash (splash covers loading).
  - Dark mode toggle → text readable on both screens.
  - No `URL`/`URLSearchParams` error in the Metro log (Review Focus #6).
- [ ] **Step 4: Commit** — `git commit -m "feat: add auth screens and tab navigation"`

---

### Task 6: My movies tab

**Files:**

- Create: `src/shared/ui/theme.ts`, `src/shared/ui/query-states.tsx`, `src/entities/watched/api/watched-queries.ts`, `src/entities/watched/ui/watched-info.tsx`, `src/entities/movie/ui/movie-card.tsx`, `src/app/(tabs)/movies/_layout.tsx`
- Modify: `src/app/(tabs)/movies/index.tsx`
- Test: `src/entities/watched/api/watched-queries.test.ts`

**Interfaces:**

- Consumes: `supabase` (Task 4), `LogoutButton` (Task 5), `WatchedMovie`, `tmdbImageUrl`, `releaseYear`, `formatDay` (Task 1).
- Produces:
  - `useThemeColors(): { text: string; secondaryText: string; background: string; card: string; border: string; tint: string; destructive: string }` from `useColorScheme()`.
  - `LoadingView()`, `ErrorView({ onRetry }: { onRetry: () => void })` (copy: `Something went wrong` / `Please try again.` / `Try again`).
  - `watchedKeys = { all: ['watched'] as const }` · `fetchWatchedList(): Promise<Array<WatchedMovie>>` (order per Global Constraints; Supabase error → `Error('Could not load your movies')`) · `watchedListQueryOptions()`.
  - `WatchedInfo({ myRating, watchedAt })` — the two Info lines from Global Constraints.
  - `MovieCard(props)` — same props as `web:src/entities/movie/ui/movie-card.tsx` minus `eager`. Whole card is a `Link` to `/movie/[id]` (`asChild` + `Pressable`); `expo-image` poster `w342`, aspect 2:3, `transition={300}`, a plain `card`-colored box when there is no poster; TMDB badge `TMDB {x.x}` only when `voteAverage` is truthy; `action` rendered outside the link.
  - Movies stack: header title `My movies`, large title on iOS, `headerRight: LogoutButton`.
  - Screen: `FlatList numColumns={2}` of `MovieCard` + `WatchedInfo` details, header line `My movies ({n})`; pull-to-refresh → `refetch()`; empty state text + `Find a movie` button → `router.navigate('/search')`; loading/error via `LoadingView`/`ErrorView`.

- [ ] **Step 1: Write the failing test** — mock `supabase.from().select().order().order()`: error → rejects with `Could not load your movies`; data → resolves to rows and was ordered `('watched_at', { ascending: false })` then `('created_at', { ascending: false })`.
- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement the modules and screen**
- [ ] **Step 4: Run tests, lint, tsc — expect PASS**
- [ ] **Step 5: Manual run — expected:** an account with rows from the web app shows the same movies in the same order with rating and date; an empty account shows the empty state; pull-to-refresh works; airplane mode + refresh → error view, Try again recovers.
- [ ] **Step 6: Commit** — `git commit -m "feat: add my movies tab"`

---

### Task 7: Search tab

**Files:**

- Create: `src/shared/lib/use-debounced-value.ts`, `src/entities/movie/api/movie-queries.ts` (`movieKeys` only), `src/features/search-movies/api/search-query.ts`, `src/app/(tabs)/search/_layout.tsx`
- Modify: `src/app/(tabs)/search/index.tsx`
- Test: `src/features/search-movies/api/search-query.test.ts`

**Interfaces:**

- Consumes: `apiFetch` (Task 4), `nextSearchPage`, `uniqueMovies`, `MAX_QUERY_LENGTH` (Task 1), `MovieCard`, `watchedListQueryOptions`, `LoadingView`, `ErrorView` (Task 6), `WatchedButton` (Task 9 — until then render nothing in `action`).
- Produces:
  - `useDebouncedValue<T>(value: T, delayMs: number): T`.
  - `movieKeys = { all: ['movies'], detail: (id) => [...], search: (query) => [...] }` (copy web) — **defined here** in `src/entities/movie/api/movie-queries.ts`, Task 8 adds `movieQueryOptions` to the same file.
  - `searchMoviesQueryOptions(query: string)` — `infiniteQueryOptions`, `queryFn` = `apiFetch<SearchMoviesResponse>(\`/api/movies/search?q=${encodeURIComponent(query)}&page=${pageParam}\`)`, `initialPageParam: 1`, `getNextPageParam: nextSearchPage`, `staleTime` 1 h.
  - Search stack: `headerSearchBarOptions` (`placeholder: 'Search movies…'`, `autoCapitalize: 'none'`, `onChangeText` → state sliced to `MAX_QUERY_LENGTH`), title `Search`.
  - Screen: query = `useDebouncedValue(text.trim(), 400)`; empty query → `Type a movie title to search.`; results `FlatList numColumns={2}` with watched ids from the cached watched list; `onEndReached` → `fetchNextPage()` when `hasNextPage && !isFetchingNextPage`; footer = spinner while fetching next page + attribution line; no results → `No movies found for "{query}".`

- [ ] **Step 1: Write the failing test** — `searchMoviesQueryOptions('star wars').queryFn` with page 2 calls `apiFetch` with `/api/movies/search?q=star%20wars&page=2`; `queryKey` equals `['movies', 'search', 'star wars']`.
- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run tests, lint, tsc — expect PASS**
- [ ] **Step 5: Manual run — expected:** typing `dune` shows results after a short pause; scrolling down loads more until 10 pages; clearing shows the hint; `zzzzqqq` shows the no-results line; airplane mode → error view.
- [ ] **Step 6: Commit** — `git commit -m "feat: add search tab"`

---

### Task 8: Movie details screen

**Files:**

- Modify: `src/entities/movie/api/movie-queries.ts`
- Create: `src/app/movie/[id].tsx`
- Test: `src/entities/movie/api/movie-queries.test.ts`

**Interfaces:**

- Consumes: `apiFetch`, `ApiError` (Task 4), `parseMovieId`, `formatRuntime`, `releaseYear`, `tmdbImageUrl` (Task 1), `watchedListQueryOptions`, `WatchedInfo`, `LoadingView`, `ErrorView`, `useThemeColors` (Task 6), `WatchedButton` (Task 9).
- Produces:
  - `movieQueryOptions(id: number)` — `queryKey: movieKeys.detail(id)`, `queryFn` returns `apiFetch<MovieDetails>(\`/api/movies/${id}\`)`but **resolves`null`on`ApiError`404**,`staleTime` 24 h.
  - Screen: `useLocalSearchParams<{ id: string }>()` → `parseMovieId`; invalid id or `null` movie → not-found view (copy from Global Constraints, button → `router.replace('/movies')`). Otherwise `ScrollView`: backdrop `w1280` (if any), poster `w500` beside title + `{year} · {runtime}`, `WatchedButton`, genre chips, `TMDB rating: x.x`, `WatchedInfo` when watched, overview. `Stack.Screen options={{ title: movie.title }}`.

- [ ] **Step 1: Write the failing tests** — `queryFn` resolves the body on 200; resolves `null` when `apiFetch` rejects with `new ApiError(404, 'Movie not found')`; rejects on `ApiError(502, …)`.
- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run tests, lint, tsc — expect PASS**
- [ ] **Step 5: Manual run — expected:** tap a card in either tab → details pushes with back gesture; `npx uri-scheme open watchedmoviesmobile://movie/999999999 --ios` → not-found view; `…/movie/abc` → not-found view.
- [ ] **Step 6: Commit** — `git commit -m "feat: add movie details screen"`

---

### Task 9: Mark as watched and remove

**Files:**

- Create: `src/features/toggle-watched/api/watched-actions.ts`, `model/use-watched-mutations.ts`, `ui/watched-button.tsx`, `ui/rating-picker.tsx`; `src/app/mark-watched/[id].tsx`
- Modify: `src/app/(tabs)/search/index.tsx`, `src/app/movie/[id].tsx` (render `WatchedButton`)
- Test: `src/features/toggle-watched/api/watched-actions.test.ts`

**Interfaces:**

- Consumes: `apiFetch` (Task 4), `supabase` (Task 4), `insertWatched`, `removeWatched`, `toIsoDay`, `AddWatchedInput` (Task 1), `watchedKeys` (Task 6).
- Produces:
  - `addWatched(input: AddWatchedInput): Promise<WatchedMovie>` — `apiFetch<{ movie: WatchedMovie }>('/api/watched', { method: 'POST', body: JSON.stringify(input) })` → `.movie`.
  - `deleteWatched(tmdbId: number): Promise<void>` — `supabase.from('watched_movies').delete().eq('tmdb_id', tmdbId)`; error → `Error('Could not remove. Try again.')`.
  - `useAddWatched()`, `useRemoveWatched()` — on success `setQueryData(watchedKeys.all, list => list ? insertWatched(list, movie) : list)` / `removeWatched(list, tmdbId)` (port `web:…/use-watched-mutations.ts`).
  - `WatchedButton({ tmdbId, movieTitle, isWatched })` — not watched: `@expo/ui` `Button` `Mark as watched` → `router.push({ pathname: '/mark-watched/[id]', params: { id: String(tmdbId), title: movieTitle } })`. Watched: `✓ Watched` label + `Remove` button (`Removing…` while pending) → `Alert.alert('Remove from watched?', 'Your watched date and rating for "{title}" will be deleted.', [Cancel, { text: 'Remove', style: 'destructive' }])`; failure → `Alert.alert(error.message)`.
  - `RatingPicker({ value, onChange })` — legend `My rating`, 1–10 in a 5×2 grid, pressing the selected value clears it (web behavior).
  - Sheet screen: title param as subtitle; `Watched on` with `DateTimePicker` from `@expo/ui/community/datetime-picker` (`value`, `maximumDate={today}`, `onValueChange`); `RatingPicker`; `Save` (`Saving…`, disabled while pending) → `mutate({ tmdbId, watchedAt: toIsoDay(date), myRating })` → success `router.back()`, error `Alert.alert(error.message)` (server copy arrives via `ApiError`, e.g. `Already in your watched list`). Invalid `id` param → `router.back()`.

- [ ] **Step 1: Write the failing tests** — `addWatched` posts `JSON.stringify({ tmdbId: 550, watchedAt: '2026-03-10', myRating: null })` to `/api/watched` with `method: 'POST'` and returns the `movie`; `deleteWatched(550)` calls `.eq('tmdb_id', 550)`; Supabase error → rejects `Could not remove. Try again.`
- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run tests, lint, tsc — expect PASS**
- [ ] **Step 5: Manual run — expected:** Search → Mark as watched → sheet → pick yesterday + rating 8 → Save → sheet closes, card shows `✓ Watched`, Movies tab shows it on top **without** a reload. Future dates can't be picked. Mark the same movie on the web app, then Save on the phone → `Already in your watched list`. Remove → confirm → disappears from both tabs. The row is visible on the web app with the same date and rating.
- [ ] **Step 6: Commit** — `git commit -m "feat: mark and remove watched movies"`

---

### Task 10: Not-found route, deploy API, docs

**Files:**

- Create: `src/app/+not-found.tsx`
- Modify: `app.json` (`expo-router` plugin `origin`), `README.md`, `CLAUDE.md` (architecture section)

**Interfaces:**

- Consumes: not-found copy (Global Constraints).
- Produces: deployed API on EAS Hosting; release builds call it.

- [ ] **Step 1: Add `+not-found.tsx`** — `Page not found` / `This page or movie doesn't exist.` / `Go to my movies` → `router.replace('/movies')`.
- [ ] **Step 2: Deploy (needs the user's `eas login` — manual):**

```bash
npx eas-cli@latest init                      # once: links the project
npx eas-cli@latest env:create --name TMDB_API_KEY --environment production --visibility secret
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --environment production
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --environment production
npx expo export --platform web && npx eas-cli@latest deploy --prod
```

Expected: a `https://<name>.expo.app` URL; `curl -i https://<name>.expo.app/api/movies/search?q=a` → `401`.

- [ ] **Step 3: Set the origin** — in `app.json` replace `"expo-router"` with `["expo-router", { "origin": "https://<name>.expo.app" }]`.
- [ ] **Step 4: Verify a release-mode run** — `npx expo run:ios --configuration Release` (or a preview EAS build) with the Mac's dev server stopped → search and Mark as watched work (Review Focus #1: background the app >1 h, reopen, search still works).
- [ ] **Step 5: Docs** — README: what the app does, env vars, `npm test`, deploy commands; CLAUDE.md architecture: API routes in `src/server/`, Supabase direct for list/delete, no tests under `src/app/`.
- [ ] **Step 6: Run `npm test`, lint, tsc, `npm run format:check` — expect PASS**
- [ ] **Step 7: Commit** — `git commit -m "feat: add not-found route and deploy config"`
