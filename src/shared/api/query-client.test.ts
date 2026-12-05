import { describe, expect, it, jest } from '@jest/globals';
import { ApiError } from './api-fetch';
import { createQueryClient } from './query-client';

jest.mock('@/shared/lib/supabase', () => ({ supabase: {} }));

async function failQuery(error: Error): Promise<jest.Mock<() => void>> {
	const onUnauthorized = jest.fn<() => void>();
	const client = createQueryClient(onUnauthorized);
	await client
		.fetchQuery({ queryKey: ['x'], queryFn: () => Promise.reject(error) })
		.catch(() => undefined);
	return onUnauthorized;
}

describe('createQueryClient', () => {
	it('calls onUnauthorized on ApiError 401', async () => {
		const onUnauthorized = await failQuery(new ApiError(401, 'x'));
		expect(onUnauthorized).toHaveBeenCalledTimes(1);
	});

	it('ignores other errors', async () => {
		const onUnauthorized = await failQuery(new ApiError(500, 'x'));
		expect(onUnauthorized).not.toHaveBeenCalled();
	});
});
