import type { WatchedMovie } from '@/entities/watched/model/types';

/**
 * Keeps the server's order: newest `watched_at` first, then newest `created_at`.
 * A new row has the newest `created_at`, so it goes before rows with the same date.
 */
export function insertWatched(
	list: Array<WatchedMovie>,
	movie: WatchedMovie,
): Array<WatchedMovie> {
	const index = list.findIndex(item => item.watched_at <= movie.watched_at);
	if (index === -1) {
		return [...list, movie];
	}
	return [...list.slice(0, index), movie, ...list.slice(index)];
}

export function removeWatched(
	list: Array<WatchedMovie>,
	tmdbId: number,
): Array<WatchedMovie> {
	return list.filter(item => item.tmdb_id !== tmdbId);
}
