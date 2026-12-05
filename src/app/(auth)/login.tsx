import { login } from '@/features/auth/api/auth';
import { AuthForm } from '@/features/auth/ui/auth-form';

// On success the session changes and the root auth guard opens the tabs.
export default function LoginScreen() {
	return (
		<AuthForm
			title='Log in'
			description='Welcome back to your movie diary.'
			submitLabel='Log in'
			submit={login}
			passwordAutoComplete='current-password'
			alternate={{ text: 'No account?', href: '/register', label: 'Register' }}
		/>
	);
}
