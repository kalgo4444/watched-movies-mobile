# Optimization plan

Audit of `src/` (~2.7k lines, December 2026). The codebase is already small and consistent,
so this is a list of specific, worthwhile changes, not a rewrite. Items are ordered by
value / effort within each section. Each one is independent and can be its own commit.

Legend: **[S]** small (< 30 min) · **[M]** medium (1–2 h) · ⚠ needs a decision first.

## Status

- **Done:** 1.1, 1.2, 1.3 (without prefetch on press-in), 1.4, 1.5 (without FlashList),
  1.6 smaller search payload, 2.1, 2.3–2.6, 3.1, 3.2, 4.2. 4.1 and 4.3 were decisions only.
- **Open, needs a decision:** 1.5 `@shopify/flash-list` (new package), 1.6 `getClaims`
  (depends on the Supabase JWT signing keys).
- **Skipped:** 2.2. README "Tests" lists "logging out clears cached data", and that test calls
  `logout(queryClient)`, so the explicit clear stays. 3.3 is optional: migrate a screen
  to `ThemedText` only while you are already editing it.

---

## 1. UI speed (what the user feels)

### 1.1 Stop refetching the watched list on every screen — [S]

`watchedListQueryOptions()` has no `staleTime`, so it refetches from Supabase each time the
Movies tab, Search results or a movie details screen mounts. Mutations already write the
result into the cache (`use-watched-mutations.ts`), so the cache is the source of truth.

- [src/entities/watched/api/watched-queries.ts](../src/entities/watched/api/watched-queries.ts):
  add `staleTime: 5 * 60_000`. Pull-to-refresh on Movies still forces a refetch.

### 1.2 Keep old search results while typing — [S]

[src/app/(tabs)/search/index.tsx](<../src/app/(tabs)/search/index.tsx>) renders
`<SearchResults key={query} />`, so every new query remounts the list and flashes a
full-screen spinner.

- Remove `key={query}` and add `placeholderData: keepPreviousData` to
  `searchMoviesQueryOptions` ([search-query.ts](../src/features/search-movies/api/search-query.ts)).
- Show a small inline spinner (or dim the list) while `isPlaceholderData` is true.
- Optionally lower `DEBOUNCE_MS` from 400 to 300.

### 1.3 Open movie details instantly — [M]

Tapping a card shows a spinner until `/api/movies/:id` returns, although title, poster,
year and rating are already in memory from the search or watched list.

- In `movieQueryOptions` (or at the call site in [movie/[id].tsx](../src/app/movie/[id].tsx)),
  use `placeholderData` built from the cached search pages / watched list, so the header
  renders immediately and genres/overview/runtime fill in after.
- Pass the card's `w342` poster as `placeholder` to the details `<Image>` so the poster never
  appears blank while `w500` loads.
- Optional: `queryClient.prefetchQuery(movieQueryOptions(id))` on press-in of `MovieCard`.

### 1.4 Optimistic remove — [S]

`useRemoveWatched` waits for Supabase before the "✓ Watched" state disappears.

- Move the list update to `onMutate`, keep a snapshot, restore it in `onError`
  ([use-watched-mutations.ts](../src/features/toggle-watched/model/use-watched-mutations.ts)).
- Keep **add** non-optimistic: the row comes from the server (TMDB snapshot, `id`, `created_at`).

### 1.5 List and image tuning — [S]

Both grids use `FlatList` with `numColumns={2}` and posters from `expo-image`.

- `MovieCard` `<Image>`: add `recyclingKey={posterPath}` (avoids showing the previous
  poster in a recycled cell) and `cachePolicy='memory-disk'`.
- Lower `transition` from 300 to ~150 ms; 300 ms feels slow when scrolling fast.
- Set `initialNumToRender={6}` and `windowSize={7}` on both lists (2 columns × 3 rows on screen).
- ⚠ If scrolling long search results still drops frames on low-end Android, switch to
  `@shopify/flash-list`. That is a new dependency, so decide first and measure before.

### 1.6 Faster API responses — [M]

- **Auth check per request.** [src/server/auth.ts](../src/server/auth.ts) calls
  `supabase.auth.getUser(token)`, a network round trip to Supabase on every search page and
  details request. ⚠ If the Supabase project uses asymmetric JWT signing keys, replace it
  with `supabase.auth.getClaims(token)`, which verifies locally. Check the project's JWT
  settings first.
- **Smaller search payload.** `fetchSearchMovies` returns the full TMDB response (overview,
  genre_ids, backdrop, popularity…). Map `results` to `MovieShort` fields in
  [src/server/tmdb.ts](../src/server/tmdb.ts) before returning. That means less JSON over mobile networks
  and less memory in the infinite-query cache.

---

## 2. Clean up

| #   | Change                                                                                                                                                                | Where                                                                                                       | Effort |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------ |
| 2.1 | `LogoutButton` uses `Alert.alert`, which does nothing on web. Use `showMessage` from `shared/ui/dialogs`.                                                             | [logout-button.tsx](../src/features/auth/ui/logout-button.tsx)                                              | S      |
| 2.2 | `logout()` calls `queryClient.clear()`, but the root layout already clears the cache whenever the session ends. Remove the duplicate and the `queryClient` parameter. | [auth.ts](../src/features/auth/api/auth.ts), [logout-button.tsx](../src/features/auth/ui/logout-button.tsx) | S      |
| 2.3 | `npm run reset-project` points to a script that doesn't exist. Delete the script entry and the note in `CLAUDE.md`.                                                   | [package.json](../package.json)                                                                             | S      |
| 2.4 | Remove exports used only inside their own file: `fetchWatchedList`, `tmdbGet`, `MAX_PAGES`, `ImageSize`, `Genre`.                                                     | watched-queries.ts, tmdb.ts, pages.ts, image-url.ts, types.ts                                               | S      |
| 2.5 | Duplicate copy: the message `'Could not remove. Try again.'` is written in both `deleteWatched` and `WatchedButton`. Show `error.message` in the button.              | [watched-button.tsx](../src/features/toggle-watched/ui/watched-button.tsx)                                  | S      |
| 2.6 | `MAX_QUERY_LENGTH` is a search rule but lives in `movie-id.ts`. Move it next to the search code it limits, for example `entities/movie/model/search.ts`.              | [movie-id.ts](../src/entities/movie/model/movie-id.ts)                                                      | S      |

---

## 3. Code and folder structure

### 3.1 Extract a shared `MovieGrid` — [M]

Movies and Search duplicate the same grid: `FlatList` with `numColumns={2}`,
`contentInsetAdjustmentBehavior`, and the same `content`/`cell` styles
(`padding: 6`, `width: '50%'`).

- Add `src/entities/movie/ui/movie-grid.tsx` with props `data`, `keyExtractor`,
  `renderCard`, plus pass-through `ListEmptyComponent`, `ListFooterComponent`,
  `onEndReached` and `refreshControl`.
- Both screens shrink to data + card props, and the list tuning from 1.5 is set once.

### 3.2 Move request validation out of `features/` — [S]

`src/server/watched-handlers.ts` imports `parseAddWatchedInput` from
`features/toggle-watched/model/input.ts`. The server should not depend on a client feature.

- Move `input.ts` to `src/entities/watched/model/add-input.ts`. Both the feature (type) and
  the server (parser) import it from there.

### 3.3 Themed text — [M], optional

Nearly every `<Text>` repeats `style={[styles.x, { color: colors.text }]}` or
`colors.secondaryText`.

- Add `src/shared/ui/themed-text.tsx`: `<ThemedText tone='primary' | 'secondary' | 'tint' | 'destructive'>`.
- Migrate a screen only when you are already editing it. Not worth a big-bang change.

### 3.4 Target layout

Only the files that move or are added are shown:

```
src/
  entities/
    movie/
      model/search.ts          ← MAX_QUERY_LENGTH (2.6)
      ui/movie-grid.tsx        ← new (3.1)
    watched/
      model/add-input.ts       ← from features/toggle-watched/model/input.ts (3.2)
  shared/
    ui/themed-text.tsx         ← new, optional (3.3)
```

Keep the rest of the layout as is: `app/` routes only, `server/` behind `+api.ts`, and the
`entities → features → app` direction.

---

## 4. Imports and exports

### 4.1 Keep deep imports, don't add barrel `index.ts` files — decision

Barrels (`@/entities/movie`) look cleaner but hurt here:

- `src/server/*` imports types and validators from `entities/`. A slice barrel would also
  pull in `movie-card.tsx` (`expo-image`, `react-native`), which would then be bundled into
  the API routes.
- Metro does not tree-shake well, and barrels make import cycles easy to create.

So keep the current style: `@/` for imports across slices, `./` or `../` inside one slice.

### 4.2 Enforce layer boundaries with lint — [S]

Add `no-restricted-imports` overrides to [oxlint.config.mts](../oxlint.config.mts):

| Files             | May not import                                     |
| ----------------- | -------------------------------------------------- |
| `src/shared/**`   | `@/entities/*`, `@/features/*`, `@/server/*`       |
| `src/entities/**` | `@/features/*`, `@/server/*`                       |
| `src/features/**` | `@/server/*`                                       |
| `src/server/**`   | `**/ui/*`, `react-native`, `expo-*` (except types) |

After 3.2 the codebase passes these rules as is. Today `server → features` is the only violation.

### 4.3 Type imports — no change

The lint config requires `import type` on its own line (`consistent-type-specifier-style:
prefer-top-level`). The paired lines like
`import { WATCHED_TABLE } …` + `import type { WatchedMovie } …` are therefore correct.
Don't merge them.

---

## Suggested order

1. 1.1, 1.2, 1.4, 2.1–2.5: quick wins, about an hour together.
2. 3.2 + 4.2: fix the one layering violation, then lock the layers with lint.
3. 1.3 and 3.1: biggest perceived-speed win and the main duplication.
4. 1.5, 1.6: measure first on a real device; 1.6 needs the Supabase JWT check.
5. 3.3: only while touching screens for other reasons.

After each step run `npm run lint`, `npx tsc --noEmit` and `npm test`, then check the
changed screens in light and dark mode on iOS, Android and web.
