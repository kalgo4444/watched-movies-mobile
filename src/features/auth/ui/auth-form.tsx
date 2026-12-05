import { useMutation } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { useState } from 'react';
import {
	KeyboardAvoidingView,
	Platform,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/shared/ui/button';
import { useThemeColors } from '@/shared/ui/theme';
import type { AuthResult, Credentials } from '../model/credentials';

type AuthFormProps = {
	title: string;
	description: string;
	submitLabel: string;
	submit: (credentials: Credentials) => Promise<AuthResult>;
	/** Runs after a result without an error. */
	onSuccess?: (result: AuthResult) => void;
	alternate: { text: string; href: '/login' | '/register'; label: string };
	passwordAutoComplete: 'current-password' | 'new-password';
};

export function AuthForm({
	title,
	description,
	submitLabel,
	submit,
	onSuccess,
	alternate,
	passwordAutoComplete,
}: AuthFormProps) {
	const colors = useThemeColors();
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const mutation = useMutation({
		mutationFn: submit,
		onSuccess: result => {
			if (result.error) {
				return;
			}
			// A message means success: clear the fields. Errors keep them.
			if (result.message) {
				setEmail('');
				setPassword('');
			}
			onSuccess?.(result);
		},
	});

	function handleSubmit() {
		if (!mutation.isPending) {
			mutation.mutate({ email, password });
		}
	}

	const error = mutation.isError
		? 'Something went wrong. Try again.'
		: mutation.data?.error;
	const message = mutation.data?.message;
	const inputStyle = [
		styles.input,
		{ color: colors.text, borderColor: colors.border },
	];

	return (
		<SafeAreaView style={styles.flex}>
			<KeyboardAvoidingView
				style={styles.flex}
				behavior={Platform.OS === 'ios' ? 'padding' : undefined}
			>
				<ScrollView
					keyboardShouldPersistTaps='handled'
					contentContainerStyle={styles.content}
				>
					<Text
						accessibilityRole='header'
						style={[styles.title, { color: colors.text }]}
					>
						{title}
					</Text>
					<Text style={{ color: colors.secondaryText }}>{description}</Text>

					<View style={styles.field}>
						<Text style={[styles.label, { color: colors.text }]}>Email</Text>
						<TextInput
							style={inputStyle}
							value={email}
							onChangeText={setEmail}
							autoComplete='email'
							keyboardType='email-address'
							autoCapitalize='none'
							autoCorrect={false}
							returnKeyType='next'
						/>
					</View>
					<View style={styles.field}>
						<Text style={[styles.label, { color: colors.text }]}>Password</Text>
						<TextInput
							style={inputStyle}
							value={password}
							onChangeText={setPassword}
							autoComplete={passwordAutoComplete}
							autoCapitalize='none'
							autoCorrect={false}
							secureTextEntry
							returnKeyType='go'
							onSubmitEditing={handleSubmit}
						/>
					</View>

					{error ? (
						<Text
							accessibilityRole='alert'
							style={{ color: colors.destructive }}
						>
							{error}
						</Text>
					) : null}
					{message ? (
						<Text style={{ color: colors.secondaryText }}>{message}</Text>
					) : null}

					<AppButton
						label={mutation.isPending ? 'Please wait…' : submitLabel}
						onPress={handleSubmit}
						disabled={mutation.isPending}
					/>
					<View style={styles.alternate}>
						<Text style={{ color: colors.secondaryText }}>
							{alternate.text}
						</Text>
						<Link href={alternate.href} replace>
							<Text style={{ color: colors.tint }}>{alternate.label}</Text>
						</Link>
					</View>
				</ScrollView>
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	content: {
		flexGrow: 1,
		justifyContent: 'center',
		gap: 16,
		padding: 24,
	},
	title: { fontSize: 28, fontWeight: '600' },
	field: { gap: 6 },
	label: { fontSize: 14, fontWeight: '500' },
	input: {
		borderWidth: StyleSheet.hairlineWidth,
		borderRadius: 10,
		paddingHorizontal: 12,
		paddingVertical: 12,
		fontSize: 16,
	},
	alternate: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
});
