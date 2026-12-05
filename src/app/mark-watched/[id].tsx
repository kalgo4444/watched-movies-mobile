import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { movieQueryOptions } from '@/entities/movie/api/movie-queries';
import { parseMovieId } from '@/entities/movie/model/movie-id';
import { useMoviePreview } from '@/features/movie-preview/model/use-movie-preview';
import { useAddWatched } from '@/features/toggle-watched/model/use-watched-mutations';
import { RatingPicker } from '@/features/toggle-watched/ui/rating-picker';
import { WatchedDatePicker } from '@/features/toggle-watched/ui/watched-date-picker';
import { toIsoDay } from '@/shared/lib/date';
import { userMessage } from '@/shared/lib/user-error';
import { AppButton } from '@/shared/ui/button';
import { showMessage } from '@/shared/ui/dialogs';
import { useThemeColors } from '@/shared/ui/theme';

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
		<ScrollView contentContainerStyle={styles.content}>
			{title ? (
				<Text style={[styles.subtitle, { color: colors.secondaryText }]}>
					{title}
				</Text>
			) : null}
			<View style={styles.field}>
				<Text style={[styles.label, { color: colors.text }]}>Watched on</Text>
				<WatchedDatePicker value={watchedAt} onChange={setWatchedAt} />
			</View>
			<RatingPicker value={rating} onChange={setRating} />
			<AppButton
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
	content: { gap: 20, padding: 20 },
	subtitle: { fontSize: 16 },
	field: { gap: 8, alignItems: 'flex-start' },
	label: { fontSize: 14, fontWeight: '500' },
});
