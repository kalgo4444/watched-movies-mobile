# Watched Movies Mobile

A native iOS/Android version of [Watched Movies](https://github.com/kalgo4444/watched-movies), built with Expo. It shares the web app's Supabase project, so both apps show the same list.

What it can do:

- Register and log in with email and password.
- Search movies on TMDB.
- Open a movie's details: poster, year, runtime, genres, TMDB rating and overview.
- Mark a movie as watched, with a date and an optional 1–10 rating.
- See your watched movies, newest first, and remove them.

## Setup

```bash
npm install
cp .env.example .env   # then fill in the values
npm run ios            # or: npm run android
```

| Variable                               | Used by              | What it is                                                     |
| -------------------------------------- | -------------------- | -------------------------------------------------------------- |
| `EXPO_PUBLIC_SUPABASE_URL`             | app + API routes     | Supabase project URL (same project as the web app)             |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | app + API routes     | Supabase publishable (anon) key                                |
| `TMDB_API_KEY`                         | API routes only      | TMDB v4 Read Access Token. Secret: never prefix `EXPO_PUBLIC_` |
| `TMDB_BASE_URL`                        | API routes, optional | Defaults to `https://api.themoviedb.org/3`                     |

The database schema is the web app's `supabase/schema.sql`; the mobile app needs no migration.

## Tests

```bash
npm test
```

Tests cover only the parts where a bug would be silent or hard to reproduce by hand:

- the watched date is saved as the local day, not the UTC day;
- the API routes reject callers without a valid Supabase token, so the TMDB key can't be used by others;
- adding a movie saves the TMDB snapshot, not client-sent data, and a duplicate returns `409 Already in your watched list`;
- TMDB failures return `502`;
- every API call uses the current access token, and a `401` logs the user out;
- the session survives being split across SecureStore entries, and signing out removes every piece;
- a session left in AsyncStorage by older versions moves to SecureStore and the old copy is deleted;
- logging out clears cached data.

Everything else (screens, formatting, pagination) is checked by running the app.

## Deploy the API

The app calls its own API routes (`src/app/api`), which keep the TMDB key on the server. Release builds need them deployed to EAS Hosting:

```bash
npx eas-cli@latest init
npx eas-cli@latest env:create --name TMDB_API_KEY --environment production --visibility secret
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --environment production
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --environment production
npx expo export --platform web && npx eas-cli@latest deploy --prod
```

Then set the deployed URL as the router origin in `app.json`, so release builds call it:

```json
["expo-router", { "origin": "https://<name>.expo.app" }]
```
