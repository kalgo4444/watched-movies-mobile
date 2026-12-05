import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

/** Layers import only from layers below them: app → features → entities → shared. */
function forbidImports(group: Array<string>, message: string) {
	return ['error', { patterns: [{ group, message }] }] as const;
}

export default defineConfig({
	extends: [cloudflare],
	env: cloudflare.env,
	ignorePatterns: [
		...cloudflare.ignorePatterns,
		'.expo/**',
		'dist/**',
		'web-build/**',
		'expo-env.d.ts',
	],
	overrides: [
		{
			files: ['src/shared/**'],
			rules: {
				'no-restricted-imports': forbidImports(
					['@/entities/**', '@/features/**', '@/server/**'],
					'shared/ is the lowest layer.',
				),
			},
		},
		{
			files: ['src/entities/**'],
			rules: {
				'no-restricted-imports': forbidImports(
					['@/features/**', '@/server/**'],
					'entities/ may import only from entities/ and shared/.',
				),
			},
		},
		{
			files: ['src/features/**'],
			rules: {
				'no-restricted-imports': forbidImports(
					['@/server/**'],
					'server/ runs only behind API routes.',
				),
			},
		},
		{
			files: ['src/server/**'],
			rules: {
				'no-restricted-imports': forbidImports(
					[
						'@/features/**',
						'@/**/ui/**',
						'@/shared/lib/supabase',
						'@/shared/lib/*session-storage*',
						'react-native',
						'expo-*',
					],
					'API routes must not bundle client or UI code.',
				),
			},
		},
	],
});
