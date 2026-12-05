import type { AddWatchedInput } from '@/entities/watched/model/add-input';
import { WATCHED_TABLE } from '@/entities/watched/model/types';
import type { WatchedMovie } from '@/entities/watched/model/types';
import { apiFetch } from '@/shared/api/api-fetch';
import { supabase } from '@/shared/lib/supabase';
import { UserError } from '@/shared/lib/user-error';

/** Through the API: the server takes the movie snapshot from TMDB, not from the client. */
export async function addWatched(
	input: AddWatchedInput,
): Promise<WatchedMovie> {
	const { movie } = await apiFetch<{ movie: WatchedMovie }>('/api/watched', {
		method: 'POST',
		body: JSON.stringify(input),
	});
	return movie;
}

// RLS limits the delete to the signed-in user's row.
export async function deleteWatched(tmdbId: number): Promise<void> {
	const { error } = await supabase
		.from(WATCHED_TABLE)
		.delete()
		.eq('tmdb_id', tmdbId);
	if (error) {
		throw new UserError('Could not remove. Try again.');
	}
}
