import type { MoviePreview } from '@/entities/movie/model/types';

export const WATCHED_TABLE = 'watched_movies';

export type WatchedMovie = {
	id: string;
	tmdb_id: number;
	title: string;
	poster_path: string | null;
	release_date: string | null;
	vote_average: number | null;
	my_rating: number | null;
	/** "YYYY-MM-DD" */
	watched_at: string;
	created_at: string;
};

export function toMoviePreview(item: WatchedMovie): MoviePreview {
	return {
		id: item.tmdb_id,
		title: item.title,
		poster_path: item.poster_path,
		release_date: item.release_date,
		vote_average: item.vote_average,
	};
}
