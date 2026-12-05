import { router } from 'expo-router';
import { Alert } from 'react-native';
import { register } from '@/features/auth/api/auth';
import type { AuthResult } from '@/features/auth/model/credentials';
import { AuthForm } from '@/features/auth/ui/auth-form';

function handleSuccess(result: AuthResult) {
	if (result.goToLogin) {
		router.replace('/login');
		if (result.message) {
			Alert.alert(result.message);
		}
	}
}

export default function RegisterScreen() {
	return (
		<AuthForm
			title='Register'
			description='Start your watched movies diary.'
			submitLabel='Create account'
			submit={register}
			onSuccess={handleSuccess}
			passwordAutoComplete='new-password'
			alternate={{
				text: 'Already have an account?',
				href: '/login',
				label: 'Log in',
			}}
		/>
	);
}
