import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { MovieCard } from '@/entities/movie/ui/movie-card';
import { MovieGrid } from '@/entities/movie/ui/movie-grid';
import { watchedListQueryOptions } from '@/entities/watched/api/watched-queries';
import { toMoviePreview } from '@/entities/watched/model/types';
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
		<MovieGrid
			data={movies}
			keyExtractor={movie => movie.id}
			refreshControl={
				<RefreshControl
					refreshing={query.isRefetching}
					onRefresh={() => void query.refetch()}
				/>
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
			renderCard={item => (
				<MovieCard
					movie={toMoviePreview(item)}
					details={
						<WatchedInfo
							myRating={item.my_rating}
							watchedAt={item.watched_at}
						/>
					}
				/>
			)}
		/>
	);
}

const styles = StyleSheet.create({
	empty: {
		alignItems: 'center',
		gap: 12,
		margin: 6,
		padding: 32,
		borderRadius: 12,
		borderCurve: 'continuous',
		borderWidth: 1,
		borderStyle: 'dashed',
	},
	emptyText: { textAlign: 'center' },
});
