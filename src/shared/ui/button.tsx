import { Button, Host } from '@expo/ui';
import type { ButtonVariant } from '@expo/ui';

type AppButtonProps = {
	label: string;
	onPress: () => void;
	disabled?: boolean;
	variant?: ButtonVariant;
};

/** Native button (SwiftUI / Compose) sized to its label. */
export function AppButton({
	label,
	onPress,
	disabled,
	variant = 'filled',
}: AppButtonProps) {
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
