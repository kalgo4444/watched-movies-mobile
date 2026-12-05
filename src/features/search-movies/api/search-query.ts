import { infiniteQueryOptions, keepPreviousData } from '@tanstack/react-query';
import { movieKeys } from '@/entities/movie/api/movie-queries';
import type { SearchMoviesResponse } from '@/entities/movie/model/types';
import { apiFetch } from '@/shared/api/api-fetch';
import { nextSearchPage } from '../model/pages';

/** Pages of one query; each query string has its own cache entry. */
export const searchMoviesQueryOptions = (query: string) =>
	infiniteQueryOptions({
		queryKey: movieKeys.search(query),
		queryFn: ({ pageParam }) =>
			apiFetch<SearchMoviesResponse>(
				`/api/movies/search?q=${encodeURIComponent(query)}&page=${pageParam}`,
			),
		initialPageParam: 1,
		getNextPageParam: nextSearchPage,
		staleTime: 60 * 60_000,
		// Keep showing the last results while the next query loads, instead of a spinner.
		placeholderData: keepPreviousData,
	});
