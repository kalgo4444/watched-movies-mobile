import { useMutation } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import {
	KeyboardAvoidingView,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { TextInputInstance } from 'react-native';
import { AppButton } from '@/shared/ui/button';
import { AppSymbol, symbols } from '@/shared/ui/app-symbol';
import { radius, spacing, useThemeColors } from '@/shared/ui/theme';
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
	const passwordRef = useRef<TextInputInstance>(null);
	const [focused, setFocused] = useState<'email' | 'password' | null>(null);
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
	function inputStyle(field: 'email' | 'password') {
		return [
			styles.input,
			{
				color: colors.text,
				backgroundColor: colors.card,
				borderColor: focused === field ? colors.tint : colors.fieldBorder,
			},
		];
	}

	return (
		<SafeAreaView style={styles.flex}>
			<KeyboardAvoidingView
				style={styles.flex}
				behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}
			>
				<ScrollView
					keyboardShouldPersistTaps='handled'
					contentContainerStyle={styles.content}
				>
					<View style={styles.intro}>
						<AppSymbol name={symbols.film} size={48} color={colors.tint} />
						<Text
							accessibilityRole='header'
							style={[styles.title, { color: colors.text }]}
						>
							{title}
						</Text>
						<Text style={[styles.description, { color: colors.secondaryText }]}>
							{description}
						</Text>
					</View>

					<View style={styles.field}>
						<Text style={[styles.label, { color: colors.text }]}>Email</Text>
						<TextInput
							style={inputStyle('email')}
							onFocus={() => setFocused('email')}
							onBlur={() => setFocused(null)}
							accessibilityLabel='Email'
							placeholder='you@example.com'
							placeholderTextColor={colors.secondaryText}
							value={email}
							onChangeText={setEmail}
							autoComplete='email'
							keyboardType='email-address'
							autoCapitalize='none'
							autoCorrect={false}
							returnKeyType='next'
							submitBehavior='submit'
							onSubmitEditing={() => passwordRef.current?.focus()}
						/>
					</View>
					<View style={styles.field}>
						<Text style={[styles.label, { color: colors.text }]}>Password</Text>
						<TextInput
							ref={passwordRef}
							style={inputStyle('password')}
							onFocus={() => setFocused('password')}
							onBlur={() => setFocused(null)}
							accessibilityLabel='Password'
							placeholder='Your password'
							placeholderTextColor={colors.secondaryText}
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
						<View style={styles.error}>
							<AppSymbol
								name={symbols.error}
								size={18}
								color={colors.destructive}
							/>
							<Text
								selectable
								accessibilityRole='alert'
								style={[styles.errorText, { color: colors.destructive }]}
							>
								{error}
							</Text>
						</View>
					) : null}
					{message ? (
						<Text style={{ color: colors.secondaryText }}>{message}</Text>
					) : null}

					<AppButton
						fullWidth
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
	intro: { alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
	title: { fontSize: 28, fontWeight: '700' },
	description: { fontSize: 15, textAlign: 'center' },
	field: { gap: 6 },
	label: { fontSize: 15, fontWeight: '600' },
	input: {
		// Same width focused or not, so the layout never shifts.
		borderWidth: 1.5,
		borderRadius: radius.md,
		borderCurve: 'continuous',
		minHeight: 50,
		paddingHorizontal: spacing.md,
		fontSize: 17,
	},
	error: { flexDirection: 'row', alignItems: 'center', gap: 6 },
	errorText: { flex: 1 },
	alternate: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
});
