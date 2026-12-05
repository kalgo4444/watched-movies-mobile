import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { movieQueryOptions } from '@/entities/movie/api/movie-queries';
import { tmdbImageUrl } from '@/entities/movie/lib/image-url';
import { releaseYear } from '@/entities/movie/lib/release-year';
import { formatRuntime } from '@/entities/movie/lib/runtime';
import { parseMovieId } from '@/entities/movie/model/movie-id';
import type { MovieDetails } from '@/entities/movie/model/types';
import { watchedListQueryOptions } from '@/entities/watched/api/watched-queries';
import { WatchedInfo } from '@/entities/watched/ui/watched-info';
import { WatchedButton } from '@/features/toggle-watched/ui/watched-button';
import { ErrorView, LoadingView, NotFoundView } from '@/shared/ui/query-states';
import { useThemeColors } from '@/shared/ui/theme';

function MovieDetailsContent({ movie }: { movie: MovieDetails }) {
	const colors = useThemeColors();
	// Reuses the cached watched list instead of a separate per-movie request.
	const { data: watchedList } = useQuery(watchedListQueryOptions());
	const watched = watchedList?.find(item => item.tmdb_id === movie.id) ?? null;
	const backdrop = tmdbImageUrl(movie.backdrop_path, 'w1280');
	const poster = tmdbImageUrl(movie.poster_path, 'w500');
	const meta = [releaseYear(movie.release_date), formatRuntime(movie.runtime)]
		.filter(part => part !== null)
		.join(' · ');

	return (
		<ScrollView
			contentInsetAdjustmentBehavior='automatic'
			contentContainerStyle={styles.content}
		>
			<Stack.Screen options={{ title: movie.title }} />
			{backdrop ? (
				<Image
					source={backdrop}
					style={[styles.backdrop, { backgroundColor: colors.card }]}
					contentFit='cover'
					transition={300}
				/>
			) : null}
			<View style={styles.header}>
				<View style={[styles.poster, { backgroundColor: colors.card }]}>
					{poster ? (
						<Image
							source={poster}
							style={StyleSheet.absoluteFill}
							contentFit='cover'
							transition={300}
							accessibilityLabel={movie.title}
						/>
					) : null}
				</View>
				<View style={styles.headerText}>
					<Text
						accessibilityRole='header'
						style={[styles.title, { color: colors.text }]}
					>
						{movie.title}
					</Text>
					{meta ? (
						<Text style={{ color: colors.secondaryText }}>{meta}</Text>
					) : null}
				</View>
			</View>
			<View style={styles.watchedButton}>
				<WatchedButton
					tmdbId={movie.id}
					movieTitle={movie.title}
					isWatched={watched !== null}
				/>
			</View>
			{movie.genres.length > 0 ? (
				<View style={styles.genres}>
					{movie.genres.map(genre => (
						<Text
							key={genre.id}
							style={[
								styles.genre,
								{ color: colors.text, backgroundColor: colors.card },
							]}
						>
							{genre.name}
						</Text>
					))}
				</View>
			) : null}
			<Text style={{ color: colors.text }}>
				TMDB rating: {movie.vote_average ? movie.vote_average.toFixed(1) : '—'}
			</Text>
			{watched ? (
				<WatchedInfo
					myRating={watched.my_rating}
					watchedAt={watched.watched_at}
				/>
			) : null}
			{movie.overview ? (
				<Text style={[styles.overview, { color: colors.text }]}>
					{movie.overview}
				</Text>
			) : null}
		</ScrollView>
	);
}

function MovieDetailsScreenContent({ movieId }: { movieId: number }) {
	const movieQuery = useQuery(movieQueryOptions(movieId));

	if (movieQuery.isPending) {
		return <LoadingView />;
	}
	if (movieQuery.isError) {
		return <ErrorView onRetry={() => void movieQuery.refetch()} />;
	}
	if (!movieQuery.data) {
		return <NotFoundView />;
	}
	return <MovieDetailsContent movie={movieQuery.data} />;
}

export default function MovieDetailsScreen() {
	const { id } = useLocalSearchParams<'/movie/[id]'>();
	const movieId = parseMovieId(id);
	if (movieId === null) {
		return <NotFoundView />;
	}
	return <MovieDetailsScreenContent movieId={movieId} />;
}

const styles = StyleSheet.create({
	content: { gap: 16, padding: 16 },
	backdrop: { aspectRatio: 16 / 9, borderRadius: 12 },
	header: { flexDirection: 'row', gap: 16, alignItems: 'center' },
	poster: {
		width: 112,
		aspectRatio: 2 / 3,
		overflow: 'hidden',
		borderRadius: 12,
	},
	headerText: { flex: 1, gap: 4 },
	title: { fontSize: 24, fontWeight: '600' },
	watchedButton: { alignItems: 'flex-start' },
	genres: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
	genre: {
		overflow: 'hidden',
		borderRadius: 8,
		paddingHorizontal: 8,
		paddingVertical: 4,
		fontSize: 13,
	},
	overview: { fontSize: 16, lineHeight: 22 },
});
