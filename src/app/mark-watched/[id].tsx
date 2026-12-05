import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { movieQueryOptions } from '@/entities/movie/api/movie-queries';
import { tmdbImageUrl } from '@/entities/movie/lib/image-url';
import { releaseYear } from '@/entities/movie/lib/release-year';
import { parseMovieId } from '@/entities/movie/model/movie-id';
import { useMoviePreview } from '@/features/movie-preview/model/use-movie-preview';
import { useAddWatched } from '@/features/toggle-watched/model/use-watched-mutations';
import { RatingPicker } from '@/features/toggle-watched/ui/rating-picker';
import { WatchedDatePicker } from '@/features/toggle-watched/ui/watched-date-picker';
import { toIsoDay } from '@/shared/lib/date';
import { userMessage } from '@/shared/lib/user-error';
import { AppButton } from '@/shared/ui/button';
import { showMessage } from '@/shared/ui/dialogs';
import { radius, spacing, useThemeColors } from '@/shared/ui/theme';

function MarkWatchedForm({ tmdbId }: { tmdbId: number }) {
	const colors = useThemeColors();
	// The title comes from the movie being saved, never from the URL:
	// a deep link could otherwise show one title and save another movie.
	// Usually the opening card is cached; load the details only when it isn't.
	const preview = useMoviePreview(tmdbId);
	const { data: details } = useQuery({
		...movieQueryOptions(tmdbId),
		enabled: preview === undefined,
	});
	const title = preview?.title ?? details?.title;
	const posterPath = preview?.poster_path ?? details?.poster_path ?? null;
	// The card's w342 poster is already in the image cache.
	const poster = tmdbImageUrl(posterPath, 'w342');
	const year = releaseYear(
		preview?.release_date ?? details?.release_date ?? null,
	);
	const [watchedAt, setWatchedAt] = useState(() => new Date());
	const [rating, setRating] = useState<number | null>(null);
	const addMutation = useAddWatched();

	function save(movieId: number) {
		addMutation.mutate(
			{ tmdbId: movieId, watchedAt: toIsoDay(watchedAt), myRating: rating },
			{
				onSuccess: () => router.back(),
				// API errors carry safe copy, e.g. "Already in your watched list".
				onError: error =>
					showMessage(userMessage(error, 'Could not save. Try again.')),
			},
		);
	}

	return (
		<ScrollView
			contentInsetAdjustmentBehavior='automatic'
			contentContainerStyle={styles.content}
		>
			{title ? (
				<View style={styles.movie}>
					<View style={[styles.poster, { backgroundColor: colors.card }]}>
						{poster ? (
							<Image
								source={poster}
								style={StyleSheet.absoluteFill}
								contentFit='cover'
							/>
						) : null}
					</View>
					<View style={styles.movieText}>
						<Text
							numberOfLines={2}
							style={[styles.movieTitle, { color: colors.text }]}
						>
							{title}
						</Text>
						{year ? (
							<Text style={{ color: colors.secondaryText }}>{year}</Text>
						) : null}
					</View>
				</View>
			) : null}
			<View
				style={[styles.group, styles.dateRow, { backgroundColor: colors.card }]}
			>
				<Text style={[styles.label, { color: colors.text }]}>Watched on</Text>
				<WatchedDatePicker value={watchedAt} onChange={setWatchedAt} />
			</View>
			<View style={[styles.group, { backgroundColor: colors.card }]}>
				<RatingPicker value={rating} onChange={setRating} />
			</View>
			<AppButton
				fullWidth
				label={addMutation.isPending ? 'Saving…' : 'Save'}
				disabled={addMutation.isPending}
				onPress={() => save(tmdbId)}
			/>
		</ScrollView>
	);
}

export default function MarkWatchedScreen() {
	const { id } = useLocalSearchParams<'/mark-watched/[id]'>();
	const tmdbId = parseMovieId(id);

	useEffect(() => {
		if (tmdbId === null) {
			router.back();
		}
	}, [tmdbId]);

	if (tmdbId === null) {
		return null;
	}
	return <MarkWatchedForm tmdbId={tmdbId} />;
}

const styles = StyleSheet.create({
	content: { gap: spacing.lg, padding: spacing.lg, alignItems: 'stretch' },
	movie: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
	poster: {
		width: 48,
		aspectRatio: 2 / 3,
		overflow: 'hidden',
		borderRadius: radius.sm,
		borderCurve: 'continuous',
	},
	movieText: { flex: 1, gap: 2 },
	movieTitle: { fontSize: 17, fontWeight: '600' },
	group: {
		padding: spacing.md,
		borderRadius: radius.md,
		borderCurve: 'continuous',
	},
	dateRow: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: spacing.sm,
	},
	label: { fontSize: 16, fontWeight: '500' },
});
