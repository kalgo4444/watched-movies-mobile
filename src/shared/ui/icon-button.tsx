import { StyleSheet, Text } from 'react-native';
import type { ColorValue } from 'react-native';
import { AppSymbol } from './app-symbol';
import type { SymbolName } from './app-symbol';
import { PressableScale } from './pressable-scale';

type IconButtonProps = {
	symbol: SymbolName;
	label: string;
	color: ColorValue;
	onPress: () => void;
	disabled?: boolean;
};

/**
 * Icon + label button built from plain views. Use it in list cells, where a
 * native @expo/ui button per cell (its own SwiftUI/Compose host) costs too much.
 */
export function IconButton({
	symbol,
	label,
	color,
	onPress,
	disabled,
}: IconButtonProps) {
	return (
		<PressableScale
			accessibilityRole='button'
			accessibilityLabel={label}
			accessibilityState={{ disabled }}
			disabled={disabled}
			onPress={onPress}
			hitSlop={8}
			style={styles.button}
		>
			<AppSymbol name={symbol} size={18} color={color} />
			<Text numberOfLines={1} style={[styles.label, { color }]}>
				{label}
			</Text>
		</PressableScale>
	);
}

const styles = StyleSheet.create({
	button: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		minHeight: 32,
	},
	label: { fontSize: 14, fontWeight: '500', flexShrink: 1 },
});
