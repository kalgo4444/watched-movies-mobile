import { handleSearch } from '@/server/movie-handlers';

export function GET(request: Request) {
	return handleSearch(request);
}
