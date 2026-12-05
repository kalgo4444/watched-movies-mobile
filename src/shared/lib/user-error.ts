const FALLBACK_MESSAGE = 'Something went wrong. Try again.';

/** An error whose message was written for the user and is safe to show. */
export class UserError extends Error {}

/** The error's own message if it was written for the user, otherwise `fallback`. */
export function userMessage(
	error: unknown,
	fallback = FALLBACK_MESSAGE,
): string {
	return error instanceof UserError ? error.message : fallback;
}
