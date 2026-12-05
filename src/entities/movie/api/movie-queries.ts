import { queryOptions } from '@tanstack/react-query';
import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import { apiFetch, isApiError } from '@/shared/api/api-fetch';
import type {
	MovieDetails,
	MovieShort,
	SearchMoviesResponse,
} from '../model/types';

export const movieKeys = {
	all: ['movies'] as const,
	detail: (id: number) => [...movieKeys.all, 'detail', id] as const,
	searches: () => [...movieKeys.all, 'search'] as const,
	search: (query: string) => [...movieKeys.searches(), query] as const,
};

/** A movie already loaded by any cached search, so its screen can open without waiting. */
export function findSearchedMovie(
	queryClient: QueryClient,
	id: number,
): MovieShort | undefined {
	const searches = queryClient.getQueriesData<
		InfiniteData<SearchMoviesResponse>
	>({ queryKey: movieKeys.searches() });
	for (const [, data] of searches) {
		const movie = data?.pages
			.flatMap(page => page.results)
			.find(result => result.id === id);
		if (movie) {
			return movie;
		}
	}
	return undefined;
}

/** Resolves null when TMDB has no movie with this id. */
async function fetchMovieDetails(id: number): Promise<MovieDetails | null> {
	try {
		return await apiFetch<MovieDetails>(`/api/movies/${id}`);
	} catch (error) {
		if (isApiError(error, 404)) {
			return null;
		}
		throw error;
	}
}

// TMDB movie data rarely changes: keep it fresh for a day.
export const movieQueryOptions = (id: number) =>
	queryOptions({
		queryKey: movieKeys.detail(id),
		queryFn: () => fetchMovieDetails(id),
		staleTime: 24 * 60 * 60_000,
	});
