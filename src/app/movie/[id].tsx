import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { movieQueryOptions } from '@/entities/movie/api/movie-queries';
import { tmdbImageUrl } from '@/entities/movie/lib/image-url';
import { releaseYear } from '@/entities/movie/lib/release-year';
import { formatRuntime } from '@/entities/movie/lib/runtime';
import { parseMovieId } from '@/entities/movie/model/movie-id';
import type { MovieDetails, MoviePreview } from '@/entities/movie/model/types';
import { watchedListQueryOptions } from '@/entities/watched/api/watched-queries';
import { WatchedInfo } from '@/entities/watched/ui/watched-info';
import { useMoviePreview } from '@/features/movie-preview/model/use-movie-preview';
import { WatchedButton } from '@/features/toggle-watched/ui/watched-button';
import { ErrorView, LoadingView, NotFoundView } from '@/shared/ui/query-states';
import { RatingBadge } from '@/shared/ui/rating-badge';
import {
	posterShadow,
	radius,
	spacing,
	useThemeColors,
} from '@/shared/ui/theme';

type MovieDetailsContentProps = {
	/** Shown at once: the card's fields, or the details once loaded. */
	movie: MoviePreview;
	/** Undefined while loading. */
	details: MovieDetails | undefined;
};

function MovieDetailsContent({ movie, details }: MovieDetailsContentProps) {
	const colors = useThemeColors();
	// Reuses the cached watched list instead of a separate per-movie request.
	const { data: watchedList } = useQuery(watchedListQueryOptions());
	const watched = watchedList?.find(item => item.tmdb_id === movie.id) ?? null;
	const backdrop = tmdbImageUrl(details?.backdrop_path ?? null, 'w1280');
	const poster = tmdbImageUrl(movie.poster_path, 'w500');
	// The card's smaller poster is usually cached already: show it until w500 loads.
	const posterPlaceholder = tmdbImageUrl(movie.poster_path, 'w342');
	const meta = [
		releaseYear(movie.release_date),
		formatRuntime(details?.runtime ?? null),
	]
		.filter(part => part !== null)
		.join(' · ');

	// Keep room for the backdrop until the details say whether there is one.
	const hasHero = backdrop !== null || details === undefined;

	return (
		<ScrollView
			contentInsetAdjustmentBehavior='automatic'
			contentContainerStyle={styles.content}
		>
			<Stack.Screen options={{ title: movie.title }} />
			{hasHero ? (
				<View style={[styles.backdrop, { backgroundColor: colors.card }]}>
					{backdrop ? (
						<Image
							source={backdrop}
							style={StyleSheet.absoluteFill}
							contentFit='cover'
							transition={150}
						/>
					) : null}
				</View>
			) : null}
			<View style={styles.body}>
				<View style={styles.header}>
					<View
						style={[
							styles.poster,
							hasHero && styles.posterOverlap,
							{ backgroundColor: colors.card },
						]}
					>
						{poster ? (
							<Image
								source={poster}
								placeholder={posterPlaceholder}
								placeholderContentFit='cover'
								style={StyleSheet.absoluteFill}
								contentFit='cover'
								transition={150}
								accessibilityLabel={movie.title}
							/>
						) : null}
					</View>
					<View style={styles.headerText}>
						<Text
							selectable
							accessibilityRole='header'
							style={[styles.title, { color: colors.text }]}
						>
							{movie.title}
						</Text>
						{meta ? (
							<Text style={[styles.meta, { color: colors.secondaryText }]}>
								{meta}
							</Text>
						) : null}
						{movie.vote_average ? (
							<RatingBadge value={movie.vote_average} />
						) : null}
					</View>
				</View>
				<View style={[styles.section, { backgroundColor: colors.card }]}>
					<WatchedButton
						tmdbId={movie.id}
						movieTitle={movie.title}
						isWatched={watched !== null}
					/>
					{watched ? (
						<WatchedInfo
							myRating={watched.my_rating}
							watchedAt={watched.watched_at}
						/>
					) : null}
				</View>
				{details ? (
					// Fades in so late details don't pop onto the screen.
					<Animated.View entering={FadeIn.duration(200)} style={styles.details}>
						{details.genres.length > 0 ? (
							<View style={styles.genres}>
								{details.genres.map(genre => (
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
						{details.overview ? (
							<View style={styles.overviewBlock}>
								<Text
									accessibilityRole='header'
									style={[styles.sectionTitle, { color: colors.text }]}
								>
									Overview
								</Text>
								<Text
									selectable
									style={[styles.overview, { color: colors.text }]}
								>
									{details.overview}
								</Text>
							</View>
						) : null}
					</Animated.View>
				) : null}
			</View>
		</ScrollView>
	);
}

function MovieDetailsScreenContent({ movieId }: { movieId: number }) {
	const preview = useMoviePreview(movieId);
	const movieQuery = useQuery(movieQueryOptions(movieId));

	if (movieQuery.isError) {
		return <ErrorView onRetry={() => void movieQuery.refetch()} />;
	}
	if (movieQuery.data === null) {
		return <NotFoundView />;
	}
	const movie = movieQuery.data ?? preview;
	if (!movie) {
		return <LoadingView />;
	}
	return <MovieDetailsContent movie={movie} details={movieQuery.data} />;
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
	content: { paddingBottom: spacing.xl },
	backdrop: { aspectRatio: 16 / 9 },
	body: {
		gap: spacing.lg,
		paddingHorizontal: spacing.lg,
		paddingTop: spacing.lg,
	},
	header: { flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-end' },
	poster: {
		width: 112,
		aspectRatio: 2 / 3,
		overflow: 'hidden',
		borderRadius: radius.md,
		borderCurve: 'continuous',
	},
	// Lifts the poster half onto the backdrop.
	posterOverlap: { marginTop: -64, boxShadow: posterShadow },
	headerText: { flex: 1, gap: spacing.xs },
	title: { fontSize: 24, fontWeight: '700' },
	meta: { fontSize: 15 },
	section: {
		gap: spacing.md,
		padding: spacing.md,
		borderRadius: radius.md,
		borderCurve: 'continuous',
	},
	genres: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
	genre: {
		overflow: 'hidden',
		borderRadius: radius.lg,
		borderCurve: 'continuous',
		paddingHorizontal: spacing.md,
		paddingVertical: 6,
		fontSize: 13,
		fontWeight: '500',
	},
	details: { gap: spacing.lg },
	overviewBlock: { gap: spacing.sm },
	sectionTitle: { fontSize: 20, fontWeight: '600' },
	overview: { fontSize: 16, lineHeight: 23 },
});
