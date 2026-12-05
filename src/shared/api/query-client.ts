import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { isApiError } from './api-fetch';

const MAX_RETRIES = 2;

function isClientError(error: Error): boolean {
	return isApiError(error) && error.status >= 400 && error.status < 500;
}

/** A 401 from any query or mutation means the session is gone: `onUnauthorized` logs out. */
export function createQueryClient(onUnauthorized: () => void): QueryClient {
	const onError = (error: Error) => {
		if (isApiError(error, 401)) {
			onUnauthorized();
		}
	};

	return new QueryClient({
		queryCache: new QueryCache({ onError }),
		mutationCache: new MutationCache({ onError }),
		defaultOptions: {
			queries: {
				retry: (failureCount, error) =>
					!isClientError(error) && failureCount < MAX_RETRIES,
			},
		},
	});
}
