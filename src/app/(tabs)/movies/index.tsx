import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { MovieCard } from '@/entities/movie/ui/movie-card';
import { watchedListQueryOptions } from '@/entities/watched/api/watched-queries';
import { WatchedInfo } from '@/entities/watched/ui/watched-info';
import { AppButton } from '@/shared/ui/button';
import { ErrorView, LoadingView } from '@/shared/ui/query-states';
import { useThemeColors } from '@/shared/ui/theme';

export default function MoviesScreen() {
	const colors = useThemeColors();
	const query = useQuery(watchedListQueryOptions());

	if (query.isPending) {
		return <LoadingView />;
	}
	if (query.isError) {
		return <ErrorView onRetry={() => void query.refetch()} />;
	}

	const movies = query.data;
	return (
		<FlatList
			contentInsetAdjustmentBehavior='automatic'
			contentContainerStyle={styles.content}
			data={movies}
			numColumns={2}
			keyExtractor={movie => movie.id}
			refreshControl={
				<RefreshControl
					refreshing={query.isRefetching}
					onRefresh={() => void query.refetch()}
				/>
			}
			ListHeaderComponent={
				<Text style={[styles.heading, { color: colors.text }]}>
					My movies{' '}
					<Text style={{ color: colors.secondaryText }}>({movies.length})</Text>
				</Text>
			}
			ListEmptyComponent={
				<View style={[styles.empty, { borderColor: colors.border }]}>
					<Text style={[styles.emptyText, { color: colors.secondaryText }]}>
						You haven&apos;t marked any movies as watched yet.
					</Text>
					<AppButton
						label='Find a movie'
						onPress={() => router.navigate('/search')}
					/>
				</View>
			}
			renderItem={({ item }) => (
				<View style={styles.cell}>
					<MovieCard
						tmdbId={item.tmdb_id}
						title={item.title}
						posterPath={item.poster_path}
						releaseDate={item.release_date}
						voteAverage={item.vote_average}
						details={
							<WatchedInfo
								myRating={item.my_rating}
								watchedAt={item.watched_at}
							/>
						}
					/>
				</View>
			)}
		/>
	);
}

const styles = StyleSheet.create({
	content: { padding: 6 },
	heading: { fontSize: 20, fontWeight: '600', padding: 6, paddingBottom: 12 },
	cell: { width: '50%', padding: 6 },
	empty: {
		alignItems: 'center',
		gap: 12,
		margin: 6,
		padding: 32,
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'dashed',
	},
	emptyText: { textAlign: 'center' },
});
