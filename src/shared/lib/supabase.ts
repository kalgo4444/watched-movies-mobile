import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/shared/config/env';
import { sessionStorage } from './session-storage';

const canPersist = sessionStorage !== undefined;

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
	auth: {
		storage: sessionStorage,
		autoRefreshToken: canPersist,
		persistSession: canPersist,
		detectSessionInUrl: false,
	},
});

/**
 * A client whose session lives only in memory: signing up with it
 * never logs the app in, so the user still has to log in explicitly.
 */
export function createSignUpClient() {
	return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
		auth: {
			autoRefreshToken: false,
			persistSession: false,
			detectSessionInUrl: false,
		},
	});
}

// Refresh the token only while the app is in the foreground.
AppState.addEventListener('change', state => {
	if (state === 'active') {
		void supabase.auth.startAutoRefresh();
	} else {
		void supabase.auth.stopAutoRefresh();
	}
});
