import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ApiError, apiFetch } from './api-fetch';

type SessionResult = { data: { session: { access_token: string } | null } };

const mockGetSession = jest.fn<() => Promise<SessionResult>>();
jest.mock('@/shared/lib/supabase', () => ({
	// Lazy: the factory runs before `mockGetSession` is initialized.
	supabase: { auth: { getSession: () => mockGetSession() } },
}));

const fetchMock = jest.spyOn(globalThis, 'fetch');

function sessionWith(token: string): SessionResult {
	return { data: { session: { access_token: token } } };
}

function sentAuthorization(call: number): string | null {
	const init = fetchMock.mock.calls[call]?.[1];
	return new Headers(init?.headers).get('Authorization');
}

beforeEach(() => {
	mockGetSession.mockReset();
	fetchMock.mockReset();
	fetchMock.mockImplementation(() => Promise.resolve(Response.json({})));
});

describe('apiFetch', () => {
	it('sends the current token', async () => {
		mockGetSession
			.mockResolvedValueOnce(sessionWith('a'))
			.mockResolvedValueOnce(sessionWith('b'));
		await apiFetch('/api/x');
		await apiFetch('/api/x');
		expect(sentAuthorization(0)).toBe('Bearer a');
		expect(sentAuthorization(1)).toBe('Bearer b');
	});

	it('throws ApiError with server message', async () => {
		mockGetSession.mockResolvedValue(sessionWith('a'));
		fetchMock.mockImplementation(() =>
			Promise.resolve(
				Response.json(
					{ error: 'Already in your watched list' },
					{ status: 409 },
				),
			),
		);
		const error = await apiFetch('/api/watched').catch(
			(error_: unknown) => error_,
		);
		expect(error).toBeInstanceOf(ApiError);
		expect(error).toMatchObject({
			status: 409,
			message: 'Already in your watched list',
		});
	});
});
