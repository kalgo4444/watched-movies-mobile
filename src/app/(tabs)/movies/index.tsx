import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { RefreshControl, StyleSheet, Text } from 'react-native';
import { MovieCard } from '@/entities/movie/ui/movie-card';
import { MovieGrid } from '@/entities/movie/ui/movie-grid';
import { watchedListQueryOptions } from '@/entities/watched/api/watched-queries';
import { toMoviePreview } from '@/entities/watched/model/types';
import { WatchedInfo } from '@/entities/watched/ui/watched-info';
import { symbols } from '@/shared/ui/app-symbol';
import { ErrorView, LoadingView, MessageView } from '@/shared/ui/query-states';
import { spacing, useThemeColors } from '@/shared/ui/theme';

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
			ListHeaderComponent={
				movies.length > 0 ? (
					<Text style={[styles.count, { color: colors.secondaryText }]}>
						{movies.length === 1 ? '1 movie' : `${movies.length} movies`}
					</Text>
				) : undefined
			}
			ListEmptyComponent={
				<MessageView
					symbol={symbols.film}
					title='No movies yet'
					description='Movies you mark as watched show up here.'
					action={{
						label: 'Find a movie',
						onPress: () => router.navigate('/search'),
					}}
				/>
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
	count: {
		fontSize: 13,
		paddingHorizontal: 6,
		paddingTop: spacing.xs,
		paddingBottom: spacing.xs,
	},
});
