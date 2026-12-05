/** @jest-environment node */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { handleSearch } from './movie-handlers';

type GetUserResult = { data: { user: { id: string } | null } };

const mockGetUser = jest.fn<(token: string) => Promise<GetUserResult>>();
jest.mock('@supabase/supabase-js', () => ({
	createClient: () => ({ auth: { getUser: mockGetUser } }),
}));

const fetchMock = jest.spyOn(globalThis, 'fetch');

function req(url: string, token: string | null = 't'): Request {
	return new Request(`http://x${url}`, {
		headers: token ? { Authorization: `Bearer ${token}` } : {},
	});
}

beforeEach(() => {
	process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://sb.test';
	process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'pk';
	process.env.TMDB_API_KEY = 'tmdb';
	mockGetUser.mockReset();
	mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
	fetchMock.mockReset();
	fetchMock.mockImplementation(() =>
		Promise.resolve(
			Response.json({ page: 1, results: [], total_pages: 1, total_results: 0 }),
		),
	);
});

describe('handleSearch', () => {
	it('401 without a token', async () => {
		const response = await handleSearch(req('/api/movies/search?q=a', null));
		expect(response.status).toBe(401);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('401 when Supabase rejects the token', async () => {
		mockGetUser.mockResolvedValue({ data: { user: null } });
		const response = await handleSearch(req('/api/movies/search?q=a'));
		expect(response.status).toBe(401);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('502 when TMDB fails', async () => {
		fetchMock.mockImplementation(() =>
			Promise.resolve(new Response(null, { status: 500 })),
		);
		const response = await handleSearch(req('/api/movies/search?q=a'));
		expect(response.status).toBe(502);
		expect(await response.json()).toEqual({
			error: 'Movie service unavailable',
		});
	});
});
