import type { ConfirmOptions } from './dialogs';

export function showMessage(message: string) {
	window.alert(message);
}

export function confirmDestructive({
	title,
	message,
	onConfirm,
}: ConfirmOptions) {
	if (window.confirm(`${title}\n\n${message}`)) {
		onConfirm();
	}
}
