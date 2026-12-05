import { StyleSheet, Text, View } from 'react-native';
import { PressableScale } from '@/shared/ui/pressable-scale';
import { useThemeColors } from '@/shared/ui/theme';

const RATINGS = Array.from({ length: 10 }, (_, i) => i + 1);

type RatingPickerProps = {
	value: number | null;
	onChange: (value: number | null) => void;
};

/** 1–10 in a 5×2 grid. Pressing the selected rating again clears it. */
export function RatingPicker({ value, onChange }: RatingPickerProps) {
	const colors = useThemeColors();

	return (
		<View style={styles.container}>
			<Text style={[styles.legend, { color: colors.text }]}>My rating</Text>
			<View style={styles.grid}>
				{RATINGS.map(rating => {
					const selected = value === rating;
					return (
						<View key={rating} style={styles.cell}>
							<PressableScale
								accessibilityRole='button'
								accessibilityState={{ selected }}
								onPress={() => onChange(selected ? null : rating)}
								style={[
									styles.option,
									selected
										? { backgroundColor: colors.tint, borderColor: colors.tint }
										: { borderColor: colors.border },
								]}
							>
								<Text
									style={[
										styles.optionText,
										{ color: selected ? colors.onTint : colors.text },
									]}
								>
									{rating}
								</Text>
							</PressableScale>
						</View>
					);
				})}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { gap: 8 },
	legend: { fontSize: 16, fontWeight: '500' },
	grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3 },
	cell: { width: '20%', padding: 3 },
	option: {
		height: 44,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 10,
		borderCurve: 'continuous',
		borderWidth: 1,
	},
	optionText: {
		fontSize: 16,
		fontWeight: '500',
		fontVariant: ['tabular-nums'],
	},
});
