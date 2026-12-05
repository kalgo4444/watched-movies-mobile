import type {
	MovieShort,
	SearchMoviesResponse,
} from '@/entities/movie/model/types';

export const MAX_PAGES = 10;

export function nextSearchPage(last: SearchMoviesResponse): number | undefined {
	return last.page < Math.min(last.total_pages, MAX_PAGES)
		? last.page + 1
		: undefined;
}

/** TMDB can repeat a movie across pages. */
export function uniqueMovies(
	pages: Array<SearchMoviesResponse>,
): Array<MovieShort> {
	const byId = new Map(
		pages.flatMap(page => page.results).map(movie => [movie.id, movie]),
	);
	return [...byId.values()];
}
