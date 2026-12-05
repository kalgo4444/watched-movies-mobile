import { Stack } from 'expo-router';

// The search bar lives in the screen (Stack.SearchBar): it drives that screen's state.
export default function SearchLayout() {
	return (
		<Stack>
			<Stack.Screen name='index' options={{ title: 'Search' }} />
		</Stack>
	);
}
