import type {
	MovieDetails,
	MovieShort,
	SearchMoviesResponse,
} from '@/entities/movie/model/types';
import { getTmdbApiKey, getTmdbBaseUrl } from './env';

const TIMEOUT_MS = 10_000;

type QueryParams = Record<string, string | number | boolean>;

/** Carries only the status, never the request, so the token can't reach logs. */
export class TmdbError extends Error {
	constructor(readonly status: number) {
		super(`TMDB request failed: ${status}`);
	}
}

async function tmdbGet<T>(path: string, params: QueryParams = {}): Promise<T> {
	const url = new URL(`${getTmdbBaseUrl()}${path}`);
	for (const [key, value] of Object.entries(params)) {
		url.searchParams.set(key, String(value));
	}
	const response = await fetch(url, {
		headers: {
			Authorization: `Bearer ${getTmdbApiKey()}`,
			Accept: 'application/json',
		},
		signal: AbortSignal.timeout(TIMEOUT_MS),
	});
	if (!response.ok) {
		throw new TmdbError(response.status);
	}
	// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the TMDB response shape is trusted.
	return (await response.json()) as T;
}

/** Keeps only the fields the app shows: TMDB sends far more per result. */
function toMovieShort(movie: MovieShort): MovieShort {
	return {
		id: movie.id,
		title: movie.title,
		poster_path: movie.poster_path,
		release_date: movie.release_date,
		vote_average: movie.vote_average,
	};
}

export async function fetchSearchMovies(
	query: string,
	page: number,
): Promise<SearchMoviesResponse> {
	const response = await tmdbGet<SearchMoviesResponse>('/search/movie', {
		query,
		page,
		include_adult: false,
	});
	return { ...response, results: response.results.map(toMovieShort) };
}

/** Returns null when TMDB has no movie with this id. */
export async function fetchMovie(id: number): Promise<MovieDetails | null> {
	try {
		return await tmdbGet<MovieDetails>(`/movie/${id}`);
	} catch (error) {
		if (error instanceof TmdbError && error.status === 404) {
			return null;
		}
		throw error;
	}
}
