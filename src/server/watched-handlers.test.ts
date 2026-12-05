/** @jest-environment node */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { handleAddWatched } from './watched-handlers';

type GetUserResult = { data: { user: { id: string } | null } };
type InsertRow = Record<string, string | number | null>;
type InsertResult = {
	data: Record<string, string | number> | null;
	error: { code: string } | null;
};

const mockGetUser = jest.fn<(token: string) => Promise<GetUserResult>>();
const mockInsert = jest.fn<(row: InsertRow) => void>();
const mockInsertResult = jest.fn<() => InsertResult>();
jest.mock('@supabase/supabase-js', () => ({
	createClient: () => ({
		auth: { getUser: mockGetUser },
		from: () => ({
			insert: (row: InsertRow) => {
				mockInsert(row);
				const result = Promise.resolve(mockInsertResult());
				return {
					select: () => ({
						single: () => ({ overrideTypes: () => result }),
					}),
				};
			},
		}),
	}),
}));

const fetchMock = jest.spyOn(globalThis, 'fetch');

const ROW = { id: 'r1', tmdb_id: 550, title: 'Fight Club' };

function req(body: string, token: string | null = 't'): Request {
	return new Request('http://x/api/watched', {
		method: 'POST',
		body,
		headers: token ? { Authorization: `Bearer ${token}` } : {},
	});
}

const validBody = JSON.stringify({
	tmdbId: 550,
	watchedAt: '2026-03-10',
	myRating: 8,
	title: 'Hacked',
});

beforeEach(() => {
	process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://sb.test';
	process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'pk';
	process.env.TMDB_API_KEY = 'tmdb';
	mockGetUser.mockReset();
	mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
	mockInsert.mockReset();
	mockInsertResult.mockReset();
	mockInsertResult.mockReturnValue({ data: ROW, error: null });
	fetchMock.mockReset();
	fetchMock.mockImplementation(() =>
		Promise.resolve(
			Response.json({
				id: 550,
				title: 'Fight Club',
				poster_path: '/a.jpg',
				release_date: '1999-10-15',
				vote_average: 8.4,
				backdrop_path: null,
				overview: '',
				runtime: 139,
				genres: [],
			}),
		),
	);
});

describe('handleAddWatched', () => {
	it('401 without a token', async () => {
		const response = await handleAddWatched(req(validBody, null));
		expect(response.status).toBe(401);
		expect(mockInsert).not.toHaveBeenCalled();
	});

	it('inserts TMDB snapshot, ignores client title', async () => {
		const response = await handleAddWatched(req(validBody));
		expect(mockInsert).toHaveBeenCalledWith({
			tmdb_id: 550,
			title: 'Fight Club',
			poster_path: '/a.jpg',
			release_date: '1999-10-15',
			vote_average: 8.4,
			my_rating: 8,
			watched_at: '2026-03-10',
		});
		expect(response.status).toBe(201);
		expect(await response.json()).toEqual({ movie: ROW });
	});

	it('409 Already in your watched list on 23505', async () => {
		mockInsertResult.mockReturnValue({ data: null, error: { code: '23505' } });
		const response = await handleAddWatched(req(validBody));
		expect(response.status).toBe(409);
		expect(await response.json()).toEqual({
			error: 'Already in your watched list',
		});
	});
});
