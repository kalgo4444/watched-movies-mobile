import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AppSymbol, symbols } from './app-symbol';
import type { SymbolName } from './app-symbol';
import { AppButton } from './button';
import { spacing, useThemeColors } from './theme';

export function LoadingView() {
	return (
		<View style={styles.center}>
			<ActivityIndicator />
		</View>
	);
}

type MessageViewProps = {
	symbol: SymbolName;
	title: string;
	description: string;
	action?: { label: string; onPress: () => void };
};

/** Centered icon, title and hint: errors, not-found and empty lists. */
export function MessageView({
	symbol,
	title,
	description,
	action,
}: MessageViewProps) {
	const colors = useThemeColors();
	return (
		<View style={styles.center}>
			<AppSymbol name={symbol} size={44} color={colors.secondaryText} />
			<Text
				accessibilityRole='header'
				style={[styles.title, { color: colors.text }]}
			>
				{title}
			</Text>
			<Text style={[styles.description, { color: colors.secondaryText }]}>
				{description}
			</Text>
			{action ? (
				<View style={styles.action}>
					<AppButton label={action.label} onPress={action.onPress} />
				</View>
			) : null}
		</View>
	);
}

export function ErrorView({ onRetry }: { onRetry: () => void }) {
	return (
		<MessageView
			symbol={symbols.error}
			title='Something went wrong'
			description='Please try again.'
			action={{ label: 'Try again', onPress: onRetry }}
		/>
	);
}

/** The single not-found UI: unknown routes and movies TMDB doesn't have. */
export function NotFoundView() {
	return (
		<MessageView
			symbol={symbols.film}
			title='Page not found'
			description="This page or movie doesn't exist."
			action={{
				label: 'Go to my movies',
				onPress: () => router.replace('/movies'),
			}}
		/>
	);
}

const styles = StyleSheet.create({
	center: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		gap: spacing.sm,
		padding: spacing.xl,
	},
	title: { fontSize: 20, fontWeight: '600', marginTop: spacing.xs },
	description: { textAlign: 'center', fontSize: 15, lineHeight: 20 },
	action: { marginTop: spacing.sm },
});
