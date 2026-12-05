import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { parseMovieId } from '@/entities/movie/model/movie-id';
import { useAddWatched } from '@/features/toggle-watched/model/use-watched-mutations';
import { RatingPicker } from '@/features/toggle-watched/ui/rating-picker';
import { WatchedDatePicker } from '@/features/toggle-watched/ui/watched-date-picker';
import { isApiError } from '@/shared/api/api-fetch';
import { toIsoDay } from '@/shared/lib/date';
import { AppButton } from '@/shared/ui/button';
import { useThemeColors } from '@/shared/ui/theme';

export default function MarkWatchedScreen() {
	const colors = useThemeColors();
	const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
	const tmdbId = parseMovieId(id);
	const [watchedAt, setWatchedAt] = useState(() => new Date());
	const [rating, setRating] = useState<number | null>(null);
	const addMutation = useAddWatched();

	useEffect(() => {
		if (tmdbId === null) {
			router.back();
		}
	}, [tmdbId]);

	if (tmdbId === null) {
		return null;
	}

	function save(movieId: number) {
		addMutation.mutate(
			{ tmdbId: movieId, watchedAt: toIsoDay(watchedAt), myRating: rating },
			{
				onSuccess: () => router.back(),
				// API errors carry safe copy, e.g. "Already in your watched list".
				onError: error =>
					Alert.alert(
						isApiError(error) ? error.message : 'Could not save. Try again.',
					),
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

const styles = StyleSheet.create({
	content: { gap: 20, padding: 20 },
	subtitle: { fontSize: 16 },
	field: { gap: 8, alignItems: 'flex-start' },
	label: { fontSize: 14, fontWeight: '500' },
});
