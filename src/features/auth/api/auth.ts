import type { QueryClient } from '@tanstack/react-query';
import { createSignUpClient, supabase } from '@/shared/lib/supabase';
import { UserError } from '@/shared/lib/user-error';
import { MIN_PASSWORD_LENGTH, readCredentials } from '../model/credentials';
import type { AuthResult, Credentials } from '../model/credentials';

function fail(error: string): AuthResult {
	return { error, message: null };
}

export async function login(input: Credentials): Promise<AuthResult> {
	const credentials = readCredentials(input);
	if (typeof credentials === 'string') {
		return fail(credentials);
	}

	const { error } = await supabase.auth.signInWithPassword(credentials);
	if (error) {
		return fail(
			error.status === 429
				? 'Too many attempts. Try again later.'
				: 'Invalid email or password',
		);
	}
	return { error: null, message: null };
}

export async function register(input: Credentials): Promise<AuthResult> {
	const credentials = readCredentials(input);
	if (typeof credentials === 'string') {
		return fail(credentials);
	}
	if (credentials.password.length < MIN_PASSWORD_LENGTH) {
		return fail(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
	}

	const client = createSignUpClient();
	const { data, error } = await client.auth.signUp(credentials);
	if (error) {
		// weak_password describes only the submitted password, so it's safe to show.
		return fail(
			error.code === 'weak_password'
				? error.message
				: 'Could not create the account. If you already have one, log in.',
		);
	}
	// "Confirm email" enabled in Supabase → no session until the user confirms.
	if (!data.session) {
		return {
			error: null,
			message: 'Check your email. If you already have an account, log in.',
		};
	}

	// signUp opened a session; close it so the user has to log in explicitly.
	await client.auth.signOut({ scope: 'local' });
	return {
		error: null,
		message: 'Account created. Please log in.',
		goToLogin: true,
	};
}

export async function logout(queryClient: QueryClient): Promise<void> {
	const { error } = await supabase.auth.signOut();
	if (error) {
		throw new UserError('Could not log out. Try again.');
	}
	// Drop the previous user's cached data.
	queryClient.clear();
}
