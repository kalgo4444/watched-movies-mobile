import { parseMovieId } from '@/entities/movie/model/movie-id';
import { MAX_QUERY_LENGTH } from '@/entities/movie/model/search';
import { jsonError, requireUser } from './auth';
import { fetchMovie, fetchSearchMovies } from './tmdb';

const MAX_TMDB_PAGE = 500;
const SERVICE_UNAVAILABLE = 'Movie service unavailable';

function parsePage(raw: string | null): number | null {
	if (raw === null) {
		return 1;
	}
	const page = Number(raw);
	return /^\d+$/.test(raw) && page >= 1 && page <= MAX_TMDB_PAGE ? page : null;
}

/** GET /api/movies/search?q=&page= */
export async function handleSearch(request: Request): Promise<Response> {
	const auth = await requireUser(request);
	if (!('user' in auth)) {
		return auth;
	}

	const params = new URL(request.url).searchParams;
	const query = (params.get('q') ?? '').trim();
	if (!query || query.length > MAX_QUERY_LENGTH) {
		return jsonError(400, 'Invalid query');
	}
	const page = parsePage(params.get('page'));
	if (page === null) {
		return jsonError(400, 'Invalid page');
	}

	try {
		return Response.json(await fetchSearchMovies(query, page));
	} catch {
		return jsonError(502, SERVICE_UNAVAILABLE);
	}
}

/** GET /api/movies/:id */
export async function handleMovie(
	request: Request,
	rawId: string,
): Promise<Response> {
	const auth = await requireUser(request);
	if (!('user' in auth)) {
		return auth;
	}

	const id = parseMovieId(rawId);
	if (id === null) {
		return jsonError(400, 'Invalid movie id');
	}

	try {
		const movie = await fetchMovie(id);
		return movie ? Response.json(movie) : jsonError(404, 'Movie not found');
	} catch {
		return jsonError(502, SERVICE_UNAVAILABLE);
	}
}
