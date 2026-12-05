// Read env per request, not at module load. Static `process.env.X` access:
// Expo inlines EXPO_PUBLIC_* only when written out in full.

function required(name: string, value: string | undefined): string {
	if (!value) {
		throw new Error(`Missing env variable: ${name}`);
	}
	return value;
}

export function getSupabaseEnv() {
	return {
		url: required(
			'EXPO_PUBLIC_SUPABASE_URL',
			process.env.EXPO_PUBLIC_SUPABASE_URL,
		),
		publishableKey: required(
			'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
			process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
		),
	};
}

export function getTmdbBaseUrl(): string {
	return process.env.TMDB_BASE_URL || 'https://api.themoviedb.org/3';
}

/** v4 Read Access Token, sent as Bearer. Server only: never `EXPO_PUBLIC_`. */
export function getTmdbApiKey(): string {
	return required('TMDB_API_KEY', process.env.TMDB_API_KEY);
}
