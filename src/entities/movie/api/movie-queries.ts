import { queryOptions } from '@tanstack/react-query';
import { apiFetch, isApiError } from '@/shared/api/api-fetch';
import type { MovieDetails } from '../model/types';

export const movieKeys = {
	all: ['movies'] as const,
	detail: (id: number) => [...movieKeys.all, 'detail', id] as const,
	search: (query: string) => [...movieKeys.all, 'search', query] as const,
};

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
