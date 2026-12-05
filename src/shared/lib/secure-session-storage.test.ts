import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { secureSessionStorage } from './secure-session-storage';

const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
	// Lazy: the factory runs before `mockStore` is initialized.
	getItemAsync: (key: string) => Promise.resolve(mockStore.get(key) ?? null),
	setItemAsync: (key: string, value: string) => {
		mockStore.set(key, value);
		return Promise.resolve();
	},
	deleteItemAsync: (key: string) => {
		mockStore.delete(key);
		return Promise.resolve();
	},
}));

const mockLegacyStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
	getItem: (key: string) => Promise.resolve(mockLegacyStore.get(key) ?? null),
	removeItem: (key: string) => {
		mockLegacyStore.delete(key);
		return Promise.resolve();
	},
}));

const KEY = 'sb-project-auth-token';

beforeEach(() => {
	mockStore.clear();
	mockLegacyStore.clear();
});

describe('secureSessionStorage', () => {
	it('reads back a session larger than one SecureStore value', async () => {
		const session = 'x'.repeat(5000);
		await secureSessionStorage.setItem(KEY, session);

		expect(await secureSessionStorage.getItem(KEY)).toBe(session);
		expect([...mockStore.values()].every(value => value.length <= 2048)).toBe(
			true,
		);
	});

	it('drops the chunks of a longer previous session', async () => {
		await secureSessionStorage.setItem(KEY, 'a'.repeat(5000));
		await secureSessionStorage.setItem(KEY, 'short');

		expect(await secureSessionStorage.getItem(KEY)).toBe('short');
		expect(mockStore.size).toBe(2);
	});

	it('removes every chunk on sign-out', async () => {
		await secureSessionStorage.setItem(KEY, 'a'.repeat(5000));
		await secureSessionStorage.removeItem(KEY);

		expect(await secureSessionStorage.getItem(KEY)).toBeNull();
		expect(mockStore.size).toBe(0);
	});

	it('moves a session from the old AsyncStorage into SecureStore and deletes it', async () => {
		mockLegacyStore.set(KEY, 'legacy-session');

		expect(await secureSessionStorage.getItem(KEY)).toBe('legacy-session');
		expect(mockLegacyStore.size).toBe(0);
		expect(await secureSessionStorage.getItem(KEY)).toBe('legacy-session');
	});
});
