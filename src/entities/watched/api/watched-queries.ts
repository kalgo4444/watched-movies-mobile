import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/shared/lib/supabase';
import { WATCHED_TABLE } from '../model/types';
import type { WatchedMovie } from '../model/types';

export const watchedKeys = {
	all: ['watched'] as const,
};

// RLS scopes rows to the signed-in user, so queries leave user_id out.
export async function fetchWatchedList(): Promise<Array<WatchedMovie>> {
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
 * Mutations write their result into `watchedKeys.all` instead of refetching.
 */
export const watchedListQueryOptions = () =>
	queryOptions({
		queryKey: watchedKeys.all,
		queryFn: fetchWatchedList,
	});
