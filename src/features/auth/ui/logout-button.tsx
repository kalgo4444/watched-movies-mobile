import { useMutation, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, Text } from 'react-native';
import { userMessage } from '@/shared/lib/user-error';
import { showMessage } from '@/shared/ui/dialogs';
import { PressableScale } from '@/shared/ui/pressable-scale';
import { useThemeColors } from '@/shared/ui/theme';
import { logout } from '../api/auth';

/** Header button. The auth guard shows Log in once the session ends. */
export function LogoutButton() {
	const colors = useThemeColors();
	const queryClient = useQueryClient();
	const mutation = useMutation({
		mutationFn: () => logout(queryClient),
		onError: error => showMessage(userMessage(error)),
	});

	return (
		<PressableScale
			accessibilityRole='button'
			disabled={mutation.isPending}
			onPress={() => mutation.mutate()}
			hitSlop={8}
			style={styles.button}
		>
			<Text style={{ color: colors.tint }}>Log out</Text>
		</PressableScale>
	);
}

const styles = StyleSheet.create({
	button: { paddingHorizontal: 8 },
});
