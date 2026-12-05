import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import { useThemeColors } from '@/shared/ui/theme';
import { logout } from '../api/auth';

/** Header button. The auth guard shows Log in once the session ends. */
export function LogoutButton() {
	const colors = useThemeColors();
	const queryClient = useQueryClient();
	const mutation = useMutation({
		mutationFn: () => logout(queryClient),
		onError: () => Alert.alert('Could not log out. Try again.'),
	});

	return (
		<Pressable
			accessibilityRole='button'
			disabled={mutation.isPending}
			onPress={() => mutation.mutate()}
			hitSlop={8}
			style={styles.button}
		>
			<Text
				style={{
					color: colors.tint,
					opacity: mutation.isPending ? 0.5 : 1,
				}}
			>
				Log out
			</Text>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	button: { paddingHorizontal: 8 },
});
