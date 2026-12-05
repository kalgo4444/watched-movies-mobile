import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store';

// SecureStore warns above 2048 bytes per value; a Supabase session is larger.
// One UTF-16 unit is at most 3 bytes in UTF-8, and user metadata can be any text.
const CHUNK_SIZE = 600;

const countKey = (key: string) => `${key}.count`;
const chunkKey = (key: string, index: number) => `${key}.${index}`;

function chunkIndexes(count: number): Array<number> {
	return Array.from({ length: count }, (_, index) => index);
}

async function readCount(key: string): Promise<number> {
	const count = Number(await getItemAsync(countKey(key)));
	return Number.isInteger(count) && count > 0 ? count : 0;
}

async function readChunks(key: string): Promise<string | null> {
	const count = await readCount(key);
	if (count === 0) {
		return null;
	}
	const chunks = await Promise.all(
		chunkIndexes(count).map(index => getItemAsync(chunkKey(key, index))),
	);
	// A missing chunk means a partial write: treat it as no session.
	if (chunks.some(chunk => chunk === null)) {
		return null;
	}
	return chunks.join('');
}

/**
 * Before SecureStore the session lived unencrypted in AsyncStorage under the same key:
 * move it here once, then delete the old copy.
 */
async function migrateLegacySession(key: string): Promise<string | null> {
	const legacy = await AsyncStorage.getItem(key);
	if (legacy === null) {
		return null;
	}
	await setItem(key, legacy);
	await AsyncStorage.removeItem(key);
	return legacy;
}

async function getItem(key: string): Promise<string | null> {
	return (await readChunks(key)) ?? migrateLegacySession(key);
}

async function removeItem(key: string): Promise<void> {
	const count = await readCount(key);
	await deleteItemAsync(countKey(key));
	await Promise.all(
		chunkIndexes(count).map(index => deleteItemAsync(chunkKey(key, index))),
	);
}

async function setItem(key: string, value: string): Promise<void> {
	await removeItem(key);
	const count = Math.ceil(value.length / CHUNK_SIZE);
	await Promise.all(
		chunkIndexes(count).map(index =>
			setItemAsync(
				chunkKey(key, index),
				value.slice(index * CHUNK_SIZE, (index + 1) * CHUNK_SIZE),
			),
		),
	);
	// Written last, so an interrupted write reads back as no session.
	await setItemAsync(countKey(key), String(count));
}

/** Supabase auth storage backed by the iOS Keychain / Android Keystore. */
export const secureSessionStorage = { getItem, setItem, removeItem };
