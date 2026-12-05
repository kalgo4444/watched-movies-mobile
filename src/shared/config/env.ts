// Static `process.env.EXPO_PUBLIC_X` access only: Expo inlines nothing else.

function required(name: string, value: string | undefined): string {
	if (!value) {
		throw new Error(`Missing env variable: ${name}`);
	}
	return value;
}

export const SUPABASE_URL = required(
	'EXPO_PUBLIC_SUPABASE_URL',
	process.env.EXPO_PUBLIC_SUPABASE_URL,
);

export const SUPABASE_PUBLISHABLE_KEY = required(
	'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
	process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
