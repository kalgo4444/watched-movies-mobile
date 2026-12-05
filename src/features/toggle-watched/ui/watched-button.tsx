import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { userMessage } from '@/shared/lib/user-error';
import { AppButton } from '@/shared/ui/button';
import { confirmDestructive, showMessage } from '@/shared/ui/dialogs';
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
				label='Mark watched'
				onPress={() =>
					router.push({
						pathname: '/mark-watched/[id]',
						params: { id: String(tmdbId) },
					})
				}
			/>
		);
	}

	function remove() {
		removeMutation.mutate(tmdbId, {
			onError: error => showMessage(userMessage(error)),
		});
	}

	function confirmRemove() {
		confirmDestructive({
			title: 'Remove from watched?',
			message: `Your watched date and rating for “${movieTitle}” will be deleted.`,
			confirmLabel: 'Remove',
			onConfirm: remove,
		});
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
