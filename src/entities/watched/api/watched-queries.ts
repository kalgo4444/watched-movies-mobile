import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import type { MoviePreview } from '@/entities/movie/model/types';
import { supabase } from '@/shared/lib/supabase';
import { toMoviePreview, WATCHED_TABLE } from '../model/types';
import type { WatchedMovie } from '../model/types';

export const watchedKeys = {
	all: ['watched'] as const,
};

// RLS scopes rows to the signed-in user, so queries leave user_id out.
async function fetchWatchedList(): Promise<Array<WatchedMovie>> {
	const { data, error } = await supabase
		.from(WATCHED_TABLE)
		.select('*')
		.order('watched_at', { ascending: false })
		.order('created_at', { ascending: false })
		.overrideTypes<Array<WatchedMovie>, { merge: false }>();
	if (error) {
		throw new Error('Could not load your movies');
	}
	return data;
}

/**
 * One cached list serves the Movies tab, the "watched" marks on Search and the details screen.
 * Mutations write their result into `watchedKeys.all` instead of refetching,
 * so screens can trust the cache instead of refetching on every mount.
 */
export const watchedListQueryOptions = () =>
	queryOptions({
		queryKey: watchedKeys.all,
		queryFn: fetchWatchedList,
		staleTime: 5 * 60_000,
	});

export function readWatchedList(
	queryClient: QueryClient,
): Array<WatchedMovie> | undefined {
	return queryClient.getQueryData(watchedListQueryOptions().queryKey);
}

/** Applies a change to the cached list in place. No cached list: nothing to update. */
export function updateWatchedList(
	queryClient: QueryClient,
	update: (list: Array<WatchedMovie>) => Array<WatchedMovie>,
): void {
	queryClient.setQueryData(watchedListQueryOptions().queryKey, list =>
		list ? update(list) : list,
	);
}

/** The cached watched row for this movie, shaped like a card. */
export function findWatchedPreview(
	queryClient: QueryClient,
	tmdbId: number,
): MoviePreview | undefined {
	const item = readWatchedList(queryClient)?.find(
		row => row.tmdb_id === tmdbId,
	);
	return item ? toMoviePreview(item) : undefined;
}
