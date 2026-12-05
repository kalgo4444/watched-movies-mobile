# AGENTS.md

## Commands

```bash
npm test                             # Jest (jest-expo preset); tests import from @jest/globals
npx jest src/server/movie-handlers   # one test file
npm run lint                         # oxlint; add a path to lint one file, --fix for safe fixes
npx tsc --noEmit                     # lint does not report compiler errors, so run this too
npm run format                       # Prettier write (format:check to verify only)
```

The project uses npm (`package-lock.json`).

## Linting and formatting

- `oxlint.config.mts` extends `@cloudflare/oxlint-config`, with type-aware rules on (backed by `tsrs`). Every enabled rule is an error, including `no-console`, `any`, non-null assertions, unsafe type assertions and floating promises.
- Prettier (`.prettierrc`) uses tabs and single quotes, including in JSX.

## Architecture

A native port of the Watched Movies web app (https://github.com/kalgo4444/watched-movies), sharing its Supabase project. Folders follow the web app's layout: `entities/`, `features/`, `shared/` under `src/`; `src/app/` replaces its `pages/`, `routes/` and `widgets/`.

- Layers import only downward: `app → features → entities → shared`. `src/server/` is reachable only from API routes and must not import client or UI code (`react-native`, `expo-*`, the Supabase client). Lint enforces this.
- `src/app/` holds routes only: no tests or helpers there. The root `Stack` gates `(tabs)`, `movie/[id]` and `mark-watched/[id]` behind `Stack.Protected` on the Supabase session; `(auth)` holds Log in and Register.
- API routes (`src/app/api/**+api.ts`) only delegate to `src/server/`. They check the caller's Supabase access token (`Authorization: Bearer`) and keep the TMDB key on the server: TMDB search, movie details, and `POST /api/watched`, which takes the movie snapshot from TMDB, never from the client.
- The app talks to Supabase directly for auth (session in SecureStore on native, AsyncStorage on web) and to read and delete its own `watched_movies` rows; RLS scopes them to the user.
- Client calls to the API go through `apiFetch` (`src/shared/api/api-fetch.ts`), which reads the token on every call. A `401` from any query or mutation signs the user out (`createQueryClient`), and the cache is cleared whenever the session ends.
- Data fetching uses TanStack Query. The watched list is one cache entry (`watchedKeys.all`) that mutations update in place.
- Tests cover only bugs that would be silent or hard to reproduce by hand: the watched date saved as the local day, API routes rejecting callers without a valid token, `POST /api/watched` saving the TMDB snapshot (duplicate → `409`), TMDB failures → `502`, `apiFetch` using the current token and logging out on `401`, the session split across SecureStore entries and migrated from AsyncStorage, and logout clearing the cache. Check everything else (screens, formatting, pagination) by running the app.
- Setup and env vars: `.env.example`. `TMDB_API_KEY` is a server-only secret, so never prefix it `EXPO_PUBLIC_`. Release builds call the API routes deployed to EAS Hosting, at the URL set as the `expo-router` `origin` in `app.json`.

Settings in `app.json` that affect how code is written:

- `experiments.reactCompiler`: React Compiler memoizes automatically, so write plain components and functions; reach for `useMemo`, `useCallback` or `memo` only with a measured reason.
- `experiments.typedRoutes`: route hrefs are type-checked against generated types in `.expo/types/`. After adding or renaming a route, run the dev server to regenerate them before trusting `tsc`.
- `web.output: "server"`: web builds are server-rendered and Expo Router API routes (`+api.ts`) are supported.
- `userInterfaceStyle: "automatic"`: screens need to work in light and dark mode.

Import aliases (`tsconfig.json`): `@/*` maps to `src/*`, `@/assets/*` to `assets/*`.
