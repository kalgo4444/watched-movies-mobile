# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## More commands

```bash
npm run format                       # Prettier write (format:check to verify only)
npm run lint -- src/app/index.tsx    # lint one file
npm run lint -- --fix                # apply safe lint fixes
npm run ios | android | web          # start the dev server for one platform
```

The project uses npm (`package-lock.json`). `npm test` runs Jest (`jest-expo` preset); tests import from `@jest/globals`.

`npm run reset-project` is broken: `scripts/reset-project.js` does not exist, although `README.md` still mentions it.

## Linting and formatting

- `oxlint.config.mts` extends `@cloudflare/oxlint-config`, with type-aware rules on (backed by `tsrs`). Every enabled rule is an error, including `no-console`, `any`, non-null assertions, unsafe type assertions and floating promises.
- Lint does not report TypeScript compiler errors, so run `npx tsc --noEmit` as well.
- Prettier (`.prettierrc`) uses tabs and single quotes, including in JSX.

## Architecture

A native port of the Watched Movies web app (https://github.com/kalgo4444/watched-movies), sharing its Supabase project. Folders follow the web app's layout: `entities/`, `features/`, `shared/` under `src/`; `src/app/` replaces its `pages/`, `routes/` and `widgets/`.

- `src/app/` holds routes only: no tests or helpers there. The root `Stack` gates `(tabs)`, `movie/[id]` and `mark-watched/[id]` behind `Stack.Protected` on the Supabase session; `(auth)` holds Log in and Register.
- API routes (`src/app/api/**+api.ts`) only delegate to `src/server/`. They check the caller's Supabase access token (`Authorization: Bearer`) and keep the TMDB key on the server: TMDB search, movie details, and `POST /api/watched`, which takes the movie snapshot from TMDB, never from the client.
- The app talks to Supabase directly for auth (session in AsyncStorage) and to read and delete its own `watched_movies` rows; RLS scopes them to the user.
- Client calls to the API go through `apiFetch` (`src/shared/api/api-fetch.ts`), which reads the token on every call. A `401` from any query or mutation signs the user out (`createQueryClient`), and the cache is cleared whenever the session ends.
- Data fetching uses TanStack Query. The watched list is one cache entry (`watchedKeys.all`) that mutations update in place.
- Tests cover only the cases listed in README "Tests"; check everything else by running the app.

Settings in `app.json` that affect how code is written:

- `experiments.reactCompiler`: React Compiler memoizes automatically, so don't add `useMemo`, `useCallback` or `memo` by default.
- `experiments.typedRoutes`: route hrefs are type-checked against generated types in `.expo/types/`. After adding or renaming a route, run the dev server to regenerate them before trusting `tsc`.
- `web.output: "server"`: web builds are server-rendered and Expo Router API routes (`+api.ts`) are supported.
- `userInterfaceStyle: "automatic"`: screens need to work in light and dark mode.

Import aliases (`tsconfig.json`): `@/*` maps to `src/*`, `@/assets/*` to `assets/*`.
