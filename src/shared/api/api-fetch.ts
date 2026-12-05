import { supabase } from '@/shared/lib/supabase';
import { UserError } from '@/shared/lib/user-error';

const FALLBACK_MESSAGE = 'Something went wrong. Try again.';

/** `message` is the API's `error` text, safe to show to the user. */
export class ApiError extends UserError {
	constructor(
		readonly status: number,
		message: string,
	) {
		super(message);
	}
}

export function isApiError(error: unknown, status?: number): error is ApiError {
	return (
		error instanceof ApiError &&
		(status === undefined || error.status === status)
	);
}

async function readErrorMessage(response: Response): Promise<string> {
	try {
		const body: unknown = await response.json();
		return typeof body === 'object' &&
			body !== null &&
			'error' in body &&
			typeof body.error === 'string'
			? body.error
			: FALLBACK_MESSAGE;
	} catch {
		return FALLBACK_MESSAGE;
	}
}

/**
 * Calls this app's API routes with the current Supabase access token.
 * The token is read on every call, so a refreshed session is always used.
 */
export async function apiFetch<T>(
	path: `/api/${string}`,
	init?: RequestInit,
): Promise<T> {
	const {
		data: { session },
	} = await supabase.auth.getSession();
	const headers = new Headers(init?.headers);
	headers.set('Content-Type', 'application/json');
	if (session) {
		headers.set('Authorization', `Bearer ${session.access_token}`);
	}

	const response = await fetch(path, { ...init, headers });
	if (!response.ok) {
		throw new ApiError(response.status, await readErrorMessage(response));
	}
	// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- our own API's response shape is trusted.
	return (await response.json()) as T;
}
