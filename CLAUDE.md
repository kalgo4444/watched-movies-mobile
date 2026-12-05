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

The project uses npm (`package-lock.json`). There is no test runner or `test` script yet.

`npm run reset-project` is broken: `scripts/reset-project.js` does not exist, although `README.md` still mentions it.

## Linting and formatting

- `oxlint.config.mts` extends `@cloudflare/oxlint-config`, with type-aware rules on (backed by `tsrs`). Every enabled rule is an error, including `no-console`, `any`, non-null assertions, unsafe type assertions and floating promises.
- Lint does not report TypeScript compiler errors, so run `npx tsc --noEmit` as well.
- Prettier (`.prettierrc`) uses tabs and single quotes, including in JSX.

## Architecture

The app is still a near-empty Expo Router skeleton: a root `Stack` in `src/app/_layout.tsx` and one screen in `src/app/index.tsx`. No data layer, state management or shared components exist yet.

Settings in `app.json` that affect how code is written:

- `experiments.reactCompiler`: React Compiler memoizes automatically, so don't add `useMemo`, `useCallback` or `memo` by default.
- `experiments.typedRoutes`: route hrefs are type-checked against generated types in `.expo/types/`. After adding or renaming a route, run the dev server to regenerate them before trusting `tsc`.
- `web.output: "server"`: web builds are server-rendered and Expo Router API routes (`+api.ts`) are supported.
- `userInterfaceStyle: "automatic"`: screens need to work in light and dark mode.

Import aliases (`tsconfig.json`): `@/*` maps to `src/*`, `@/assets/*` to `assets/*`.
