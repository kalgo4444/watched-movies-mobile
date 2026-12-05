import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AppButton } from './button';
import { useThemeColors } from './theme';

export function LoadingView() {
	return (
		<View style={styles.center}>
			<ActivityIndicator />
		</View>
	);
}

type MessageViewProps = {
	title: string;
	description: string;
	actionLabel: string;
	onAction: () => void;
};

function MessageView({
	title,
	description,
	actionLabel,
	onAction,
}: MessageViewProps) {
	const colors = useThemeColors();
	return (
		<View style={styles.center}>
			<Text
				accessibilityRole='header'
				style={[styles.title, { color: colors.text }]}
			>
				{title}
			</Text>
			<Text style={[styles.description, { color: colors.secondaryText }]}>
				{description}
			</Text>
			<AppButton label={actionLabel} onPress={onAction} />
		</View>
	);
}

export function ErrorView({ onRetry }: { onRetry: () => void }) {
	return (
		<MessageView
			title='Something went wrong'
			description='Please try again.'
			actionLabel='Try again'
			onAction={onRetry}
		/>
	);
}

/** The single not-found UI: unknown routes and movies TMDB doesn't have. */
export function NotFoundView() {
	return (
		<MessageView
			title='Page not found'
			description="This page or movie doesn't exist."
			actionLabel='Go to my movies'
			onAction={() => router.replace('/movies')}
		/>
	);
}

const styles = StyleSheet.create({
	center: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
		padding: 24,
	},
	title: { fontSize: 20, fontWeight: '600' },
	description: { textAlign: 'center' },
});
