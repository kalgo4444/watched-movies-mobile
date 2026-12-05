import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import {
	ActivityIndicator,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from 'react-native';
import { MAX_QUERY_LENGTH } from '@/entities/movie/model/search';
import { MovieCard } from '@/entities/movie/ui/movie-card';
import { MovieGrid } from '@/entities/movie/ui/movie-grid';
import { watchedListQueryOptions } from '@/entities/watched/api/watched-queries';
import { searchMoviesQueryOptions } from '@/features/search-movies/api/search-query';
import { uniqueMovies } from '@/features/search-movies/model/pages';
import { WatchedButton } from '@/features/toggle-watched/ui/watched-button';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
import { ErrorView, LoadingView } from '@/shared/ui/query-states';
import { useThemeColors } from '@/shared/ui/theme';

const DEBOUNCE_MS = 300;

function Attribution() {
	const colors = useThemeColors();
	return (
		<Text style={[styles.attribution, { color: colors.secondaryText }]}>
			This product uses the TMDB API but is not endorsed or certified by TMDB.
		</Text>
	);
}

function SearchResults({ query }: { query: string }) {
	const colors = useThemeColors();
	const search = useInfiniteQuery(searchMoviesQueryOptions(query));
	const { data: watchedList } = useQuery(watchedListQueryOptions());

	if (search.isPending) {
		return <LoadingView />;
	}
	if (search.isError) {
		return <ErrorView onRetry={() => void search.refetch()} />;
	}

	const movies = uniqueMovies(search.data.pages);
	const watchedIds = new Set(watchedList?.map(item => item.tmdb_id));
	// Old results stay on screen (dimmed) while the new query loads.
	const isStale = search.isPlaceholderData;

	function loadMore() {
		if (search.hasNextPage && !search.isFetchingNextPage && !isStale) {
			void search.fetchNextPage();
		}
	}

	return (
		<MovieGrid
			// A new key remounts the list, so each query's results start at the top.
			key={isStale ? 'stale' : query}
			style={isStale ? styles.stale : undefined}
			data={movies}
			keyExtractor={movie => String(movie.id)}
			onEndReached={loadMore}
			ListEmptyComponent={
				<Text style={[styles.message, { color: colors.secondaryText }]}>
					No movies found for “{query}”.
				</Text>
			}
			ListFooterComponent={
				<View style={styles.footer}>
					{search.isFetchingNextPage ? <ActivityIndicator /> : null}
					<Attribution />
				</View>
			}
			renderCard={item => (
				<MovieCard
					movie={item}
					action={
						<WatchedButton
							tmdbId={item.id}
							movieTitle={item.title}
							isWatched={watchedIds.has(item.id)}
						/>
					}
				/>
			)}
		/>
	);
}

export default function SearchScreen() {
	const colors = useThemeColors();
	const [text, setText] = useState('');
	const query = useDebouncedValue(text.trim(), DEBOUNCE_MS);

	return (
		<>
			<Stack.SearchBar
				placeholder='Search movies…'
				autoCapitalize='none'
				onChangeText={event =>
					setText(event.nativeEvent.text.slice(0, MAX_QUERY_LENGTH))
				}
			/>
			{query ? (
				<SearchResults query={query} />
			) : (
				<ScrollView
					contentInsetAdjustmentBehavior='automatic'
					contentContainerStyle={styles.content}
				>
					<Text style={[styles.message, { color: colors.secondaryText }]}>
						Type a movie title to search.
					</Text>
					<Attribution />
				</ScrollView>
			)}
		</>
	);
}

const styles = StyleSheet.create({
	content: { padding: 6 },
	stale: { opacity: 0.5 },
	message: { padding: 6 },
	footer: { alignItems: 'center', gap: 12, paddingVertical: 16 },
	attribution: { fontSize: 12, textAlign: 'center', paddingHorizontal: 12 },
});
