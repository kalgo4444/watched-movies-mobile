export type MovieShort = {
	id: number;
	title: string;
	poster_path: string | null;
	/** "YYYY-MM-DD" or "" when unknown. */
	release_date: string;
	vote_average: number;
};

/** What a card or the details header shows; search results and watched rows both fit. */
export type MoviePreview = {
	id: number;
	title: string;
	poster_path: string | null;
	release_date: string | null;
	vote_average: number | null;
};

type Genre = { id: number; name: string };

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
