import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { userMessage } from '@/shared/lib/user-error';
import { AppSymbol, symbols } from '@/shared/ui/app-symbol';
import { AppButton } from '@/shared/ui/button';
import { confirmDestructive, showMessage } from '@/shared/ui/dialogs';
import { IconButton } from '@/shared/ui/icon-button';
import { useThemeColors } from '@/shared/ui/theme';
import { useRemoveWatched } from '../model/use-watched-mutations';

type WatchedButtonProps = {
	tmdbId: number;
	movieTitle: string;
	isWatched: boolean;
	/** Plain-view icon button for list cells; the full native buttons otherwise. */
	compact?: boolean;
};

export function WatchedButton({
	tmdbId,
	movieTitle,
	isWatched,
	compact = false,
}: WatchedButtonProps) {
	const colors = useThemeColors();
	const removeMutation = useRemoveWatched();

	function openMarkWatched() {
		router.push({
			pathname: '/mark-watched/[id]',
			params: { id: String(tmdbId) },
		});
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

	if (compact) {
		return isWatched ? (
			<IconButton
				symbol={symbols.watched}
				label={removeMutation.isPending ? 'Removing…' : 'Watched'}
				color={colors.secondaryText}
				disabled={removeMutation.isPending}
				onPress={confirmRemove}
			/>
		) : (
			<IconButton
				symbol={symbols.add}
				label='Mark watched'
				color={colors.tint}
				onPress={openMarkWatched}
			/>
		);
	}

	if (!isWatched) {
		return <AppButton label='Mark watched' onPress={openMarkWatched} />;
	}

	return (
		<View style={styles.row}>
			<View style={styles.status}>
				<AppSymbol name={symbols.watched} size={20} color={colors.tint} />
				<Text style={[styles.watched, { color: colors.text }]}>Watched</Text>
			</View>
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
	row: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
	},
	status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
	watched: { fontSize: 15, fontWeight: '600' },
});
