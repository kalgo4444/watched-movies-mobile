import type { Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '@/shared/lib/supabase';

type SessionState = { session: Session | null; isLoading: boolean };

const SessionContext = createContext<SessionState>({
	session: null,
	isLoading: true,
});

export function SessionProvider({ children }: { children: ReactNode }) {
	const [state, setState] = useState<SessionState>({
		session: null,
		isLoading: true,
	});

	useEffect(() => {
		void supabase.auth.getSession().then(({ data }) => {
			setState({ session: data.session, isLoading: false });
		});
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((_event, session) => {
			setState({ session, isLoading: false });
		});
		return () => subscription.unsubscribe();
	}, []);

	return <SessionContext value={state}>{children}</SessionContext>;
}

export function useSession(): SessionState {
	return use(SessionContext);
}
