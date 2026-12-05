export const MIN_PASSWORD_LENGTH = 8;

export type Credentials = { email: string; password: string };

export type AuthResult = {
	error: string | null;
	message: string | null;
	/** Registered: send the user to Log in. */
	goToLogin?: boolean;
};

export function readCredentials(input: Credentials): Credentials | string {
	const email = input.email.trim();
	if (!email) {
		return 'Email is required';
	}
	if (!input.password) {
		return 'Password is required';
	}
	return { email, password: input.password };
}
