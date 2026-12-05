import { StyleSheet, Text, View } from 'react-native';
import { formatDay } from '@/shared/lib/date';
import { useThemeColors } from '@/shared/ui/theme';

type WatchedInfoProps = { myRating: number | null; watchedAt: string };

export function WatchedInfo({ myRating, watchedAt }: WatchedInfoProps) {
	const colors = useThemeColors();
	return (
		<View style={styles.container}>
			<Text style={[styles.rating, { color: colors.text }]}>
				My rating: {myRating ? `${myRating}/10` : '—'}
			</Text>
			<Text style={[styles.date, { color: colors.secondaryText }]}>
				Watched: {formatDay(watchedAt)}
			</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { gap: 2 },
	rating: { fontSize: 14, fontWeight: '500' },
	date: { fontSize: 14 },
});
