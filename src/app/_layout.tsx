import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { hide as hideSplash, preventAutoHideAsync } from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { SessionProvider, useSession } from '@/features/auth/model/session';
import { createQueryClient } from '@/shared/api/query-client';
import { supabase } from '@/shared/lib/supabase';

void preventAutoHideAsync();

function RootNavigator() {
	const { session, isLoading } = useSession();
	const queryClient = useQueryClient();
	const signedIn = session !== null;

	useEffect(() => {
		if (!isLoading) {
			hideSplash();
		}
	}, [isLoading]);

	// However the session ended (log out, revoked, expired), drop that user's data.
	useEffect(() => {
		if (!signedIn) {
			queryClient.clear();
		}
	}, [signedIn, queryClient]);

	if (isLoading) {
		return null;
	}

	return (
		<Stack>
			<Stack.Protected guard={signedIn}>
				<Stack.Screen name='index' options={{ headerShown: false }} />
				<Stack.Screen name='(tabs)' options={{ headerShown: false }} />
				<Stack.Screen
					name='movie/[id]'
					// Opened from either tab: a back title would read "(tabs)".
					options={{ title: '', headerBackButtonDisplayMode: 'minimal' }}
				/>
				<Stack.Screen
					name='mark-watched/[id]'
					options={{
						presentation: 'formSheet',
						sheetAllowedDetents: [0.6],
						sheetGrabberVisible: true,
						title: 'Mark as watched',
					}}
				/>
			</Stack.Protected>
			<Stack.Protected guard={!signedIn}>
				<Stack.Screen name='(auth)' options={{ headerShown: false }} />
			</Stack.Protected>
		</Stack>
	);
}

export default function RootLayout() {
	const colorScheme = useColorScheme();
	const [queryClient] = useState(() =>
		createQueryClient(() => void supabase.auth.signOut({ scope: 'local' })),
	);

	return (
		<ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
			<QueryClientProvider client={queryClient}>
				<SessionProvider>
					<RootNavigator />
				</SessionProvider>
			</QueryClientProvider>
		</ThemeProvider>
	);
}
