const MAX_TMDB_ID = 2_147_483_647; // Postgres int

export const MAX_QUERY_LENGTH = 100;

export function isValidTmdbId(id: unknown): id is number {
	return (
		typeof id === 'number' &&
		Number.isInteger(id) &&
		id > 0 &&
		id <= MAX_TMDB_ID
	);
}

export function parseMovieId(raw: string): number | null {
	// Digits only: Number() also accepts "1e3", "0x10" and padded strings.
	const id = Number(raw);
	return /^\d+$/.test(raw) && isValidTmdbId(id) ? id : null;
}
