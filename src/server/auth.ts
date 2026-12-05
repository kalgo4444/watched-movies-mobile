import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getSupabaseEnv } from './env';

const BEARER = /^Bearer (\S+)$/;

export function jsonError(status: number, error: string): Response {
	return Response.json({ error }, { status });
}

/**
 * API routes are public endpoints, so every handler checks the caller's
 * Supabase access token. The returned client runs queries as that user (RLS applies).
 */
export async function requireUser(
	request: Request,
): Promise<{ supabase: SupabaseClient; user: User } | Response> {
	const authorization = request.headers.get('Authorization') ?? '';
	const token = BEARER.exec(authorization)?.[1];
	if (!token) {
		return jsonError(401, 'Unauthorized');
	}

	const { url, publishableKey } = getSupabaseEnv();
	const supabase = createClient(url, publishableKey, {
		global: { headers: { Authorization: authorization } },
		auth: { persistSession: false, autoRefreshToken: false },
	});
	const {
		data: { user },
	} = await supabase.auth.getUser(token);
	if (!user) {
		return jsonError(401, 'Unauthorized');
	}
	return { supabase, user };
}
