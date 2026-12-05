import { Redirect } from 'expo-router';

// "/" has no screen of its own: open the Movies tab (or Log in, via the auth guard).
export default function Index() {
	return <Redirect href='/movies' />;
}
