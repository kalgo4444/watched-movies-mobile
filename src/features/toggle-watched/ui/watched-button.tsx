import { router } from 'expo-router';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '@/shared/ui/button';
import { useThemeColors } from '@/shared/ui/theme';
import { useRemoveWatched } from '../model/use-watched-mutations';

type WatchedButtonProps = {
	tmdbId: number;
	movieTitle: string;
	isWatched: boolean;
};

export function WatchedButton({
	tmdbId,
	movieTitle,
	isWatched,
}: WatchedButtonProps) {
	const colors = useThemeColors();
	const removeMutation = useRemoveWatched();

	if (!isWatched) {
		return (
			<AppButton
				label='Mark as watched'
				onPress={() =>
					router.push({
						pathname: '/mark-watched/[id]',
						params: { id: String(tmdbId), title: movieTitle },
					})
				}
			/>
		);
	}

	function remove() {
		removeMutation.mutate(tmdbId, {
			onError: () => Alert.alert('Could not remove. Try again.'),
		});
	}

	function confirmRemove() {
		Alert.alert(
			'Remove from watched?',
			`Your watched date and rating for “${movieTitle}” will be deleted.`,
			[
				{ text: 'Cancel', style: 'cancel' },
				{ text: 'Remove', style: 'destructive', onPress: remove },
			],
		);
	}

	return (
		<View style={styles.row}>
			<Text style={[styles.watched, { color: colors.text }]}>✓ Watched</Text>
			<AppButton
				variant='outlined'
				label={removeMutation.isPending ? 'Removing…' : 'Remove'}
				disabled={removeMutation.isPending}
				onPress={confirmRemove}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
	watched: { fontSize: 14, fontWeight: '500' },
});
