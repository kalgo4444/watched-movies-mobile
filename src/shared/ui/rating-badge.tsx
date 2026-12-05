import { StyleSheet, Text, View } from 'react-native';
import type { ColorValue } from 'react-native';
import { radius, scrim, useThemeColors } from './theme';

type RatingBadgeProps = {
	value: number;
	/** `overlay` sits on a poster; `inline` sits in text on the screen background. */
	variant?: 'overlay' | 'inline';
	/** Digits after the point: 1 for TMDB averages, 0 for my 1–10 rating. */
	digits?: number;
};

/**
 * "★ 7.3". The star is a text glyph, not an icon view: it costs nothing in
 * list cells and lines up with the number.
 */
export function RatingBadge({
	value,
	variant = 'inline',
	digits = 1,
}: RatingBadgeProps) {
	const colors = useThemeColors();
	const overlay = variant === 'overlay';
	const textColor: ColorValue = overlay ? scrim.text : colors.text;

	return (
		<View
			accessible
			accessibilityLabel={`Rating ${value.toFixed(digits)}`}
			style={[styles.badge, overlay && styles.overlay]}
		>
			<Text style={[styles.star, { color: colors.rating }]}>★</Text>
			<Text style={[styles.value, { color: textColor }]}>
				{value.toFixed(digits)}
			</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	badge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
	overlay: {
		backgroundColor: scrim.background,
		borderRadius: radius.sm,
		borderCurve: 'continuous',
		paddingHorizontal: 6,
		paddingVertical: 2,
	},
	star: { fontSize: 12 },
	value: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
