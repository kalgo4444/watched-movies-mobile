import type { MovieDetails } from '@/entities/movie/model/types';
import { WATCHED_TABLE } from '@/entities/watched/model/types';
import type { WatchedMovie } from '@/entities/watched/model/types';
import { parseAddWatchedInput } from '@/features/toggle-watched/model/input';
import type { AddWatchedInput } from '@/features/toggle-watched/model/input';
import { jsonError, requireUser } from './auth';
import { fetchMovie } from './tmdb';

const UNIQUE_VIOLATION = '23505';
const SAVE_FAILED = 'Could not save. Try again.';

async function readInput(request: Request): Promise<AddWatchedInput | string> {
	try {
		const body: unknown = await request.json();
		return parseAddWatchedInput(body);
	} catch {
		return 'Invalid input';
	}
}

/**
 * POST /api/watched — the movie snapshot is fetched from TMDB here,
 * never taken from the client.
 */
export async function handleAddWatched(request: Request): Promise<Response> {
	const auth = await requireUser(request);
	if (!('user' in auth)) {
		return auth;
	}

	const input = await readInput(request);
	if (typeof input === 'string') {
		return jsonError(400, input);
	}

	let movie: MovieDetails | null;
	try {
		movie = await fetchMovie(input.tmdbId);
	} catch {
		return jsonError(500, SAVE_FAILED);
	}
	if (!movie) {
		return jsonError(404, 'Movie not found');
	}

	const { data: saved, error } = await auth.supabase
		.from(WATCHED_TABLE)
		.insert({
			tmdb_id: movie.id,
			title: movie.title,
			poster_path: movie.poster_path,
			release_date: movie.release_date || null,
			vote_average: movie.vote_average,
			my_rating: input.myRating,
			watched_at: input.watchedAt,
		})
		.select('*')
		.single()
		.overrideTypes<WatchedMovie, { merge: false }>();
	if (error) {
		return error.code === UNIQUE_VIOLATION
			? jsonError(409, 'Already in your watched list')
			: jsonError(500, SAVE_FAILED);
	}
	return Response.json({ movie: saved }, { status: 201 });
}
