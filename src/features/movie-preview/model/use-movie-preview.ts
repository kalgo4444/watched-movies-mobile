import { useQueryClient } from '@tanstack/react-query';
import { findSearchedMovie } from '@/entities/movie/api/movie-queries';
import type { MoviePreview } from '@/entities/movie/model/types';
import { findWatchedPreview } from '@/entities/watched/api/watched-queries';

/** What the card that opened this screen already showed, from Search or My movies. */
export function useMoviePreview(tmdbId: number): MoviePreview | undefined {
	const queryClient = useQueryClient();
	return (
		findSearchedMovie(queryClient, tmdbId) ??
		findWatchedPreview(queryClient, tmdbId)
	);
}
