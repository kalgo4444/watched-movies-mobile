import { Alert } from 'react-native';

// Web has its own version in dialogs.web.ts: react-native-web's Alert.alert is a no-op.

export type ConfirmOptions = {
	title: string;
	message: string;
	confirmLabel: string;
	onConfirm: () => void;
};

export function showMessage(message: string) {
	Alert.alert(message);
}

export function confirmDestructive({
	title,
	message,
	confirmLabel,
	onConfirm,
}: ConfirmOptions) {
	Alert.alert(title, message, [
		{ text: 'Cancel', style: 'cancel' },
		{ text: confirmLabel, style: 'destructive', onPress: onConfirm },
	]);
}
