import { handleAddWatched } from '@/server/watched-handlers';

export function POST(request: Request) {
	return handleAddWatched(request);
}
