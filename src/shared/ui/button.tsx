import { Button, Host } from '@expo/ui';
import type { ButtonVariant } from '@expo/ui';
import { StyleSheet, Text } from 'react-native';
import { PressableScale } from './pressable-scale';
import { radius, useThemeColors } from './theme';

type AppButtonProps = {
	label: string;
	onPress: () => void;
	disabled?: boolean;
	variant?: ButtonVariant;
	/** Large filled button that spans its container, for a screen's main action. */
	fullWidth?: boolean;
};

/**
 * Native button (SwiftUI / Compose) sized to its label. `fullWidth` draws a
 * plain-view button instead: a native bordered button does not stretch its
 * background with the frame.
 */
export function AppButton({
	label,
	onPress,
	disabled,
	variant = 'filled',
	fullWidth = false,
}: AppButtonProps) {
	if (fullWidth) {
		return (
			<FullWidthButton label={label} onPress={onPress} disabled={disabled} />
		);
	}
	return (
		<Host matchContents>
			<Button
				label={label}
				onPress={onPress}
				disabled={disabled}
				variant={variant}
			/>
		</Host>
	);
}

type FullWidthButtonProps = Pick<
	AppButtonProps,
	'label' | 'onPress' | 'disabled'
>;

function FullWidthButton({ label, onPress, disabled }: FullWidthButtonProps) {
	const colors = useThemeColors();
	return (
		<PressableScale
			accessibilityRole='button'
			accessibilityState={{ disabled }}
			disabled={disabled}
			onPress={onPress}
			style={[styles.fullWidth, { backgroundColor: colors.tint }]}
		>
			<Text style={[styles.fullWidthLabel, { color: colors.onTint }]}>
				{label}
			</Text>
		</PressableScale>
	);
}

const styles = StyleSheet.create({
	fullWidth: {
		alignSelf: 'stretch',
		minHeight: 50,
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 16,
		borderRadius: radius.md,
		borderCurve: 'continuous',
	},
	fullWidthLabel: { fontSize: 17, fontWeight: '600' },
});
