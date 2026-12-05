export type MovieShort = {
	id: number;
	title: string;
	poster_path: string | null;
	/** "YYYY-MM-DD" or "" when unknown. */
	release_date: string;
	vote_average: number;
};

export type Genre = { id: number; name: string };

export type MovieDetails = MovieShort & {
	backdrop_path: string | null;
	overview: string;
	runtime: number | null;
	genres: Array<Genre>;
};

export type SearchMoviesResponse = {
	page: number;
	results: Array<MovieShort>;
	total_pages: number;
	total_results: number;
};
