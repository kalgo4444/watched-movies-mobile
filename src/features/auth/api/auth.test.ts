import { describe, expect, it, jest } from '@jest/globals';
import { QueryClient } from '@tanstack/react-query';
import { logout } from './auth';

jest.mock('@/shared/lib/supabase', () => ({
	supabase: { auth: { signOut: () => Promise.resolve({ error: null }) } },
	createSignUpClient: () => ({}),
}));

describe('logout', () => {
	it('logout clears the query cache', async () => {
		const queryClient = new QueryClient();
		queryClient.setQueryData(['watched'], [1]);
		await logout(queryClient);
		expect(queryClient.getQueryData(['watched'])).toBeUndefined();
	});
});
