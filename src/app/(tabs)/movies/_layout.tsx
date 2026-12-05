import { Stack } from 'expo-router';
import { LogoutButton } from '@/features/auth/ui/logout-button';

export default function MoviesLayout() {
	return (
		<Stack>
			<Stack.Screen
				name='index'
				options={{
					title: 'My movies',
					headerLargeTitleEnabled: true,
					headerRight: () => <LogoutButton />,
				}}
			/>
		</Stack>
	);
}
