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
