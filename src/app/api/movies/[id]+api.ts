import { handleMovie } from '@/server/movie-handlers';

export function GET(request: Request, { id }: Record<string, string>) {
	return handleMovie(request, id);
}
