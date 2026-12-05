import { StyleSheet, Text, View } from 'react-native';
import { formatDay } from '@/shared/lib/date';
import { RatingBadge } from '@/shared/ui/rating-badge';
import { useThemeColors } from '@/shared/ui/theme';

type WatchedInfoProps = { myRating: number | null; watchedAt: string };

/** "★ 8 · 10 Mar 2026": my rating (when set) and the day I watched it. */
export function WatchedInfo({ myRating, watchedAt }: WatchedInfoProps) {
	const colors = useThemeColors();
	return (
		<View style={styles.row}>
			{myRating ? <RatingBadge value={myRating} digits={0} /> : null}
			<Text
				accessibilityLabel={`Watched ${formatDay(watchedAt)}`}
				style={[styles.date, { color: colors.secondaryText }]}
			>
				{myRating ? '· ' : 'Watched '}
				{formatDay(watchedAt)}
			</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	row: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
	date: { fontSize: 13 },
});
