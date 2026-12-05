import AsyncStorage from '@react-native-async-storage/async-storage';

// Web (SecureStore has no web implementation). Server rendering
// (`expo export --platform web`, needed to deploy the API) has no `window`,
// and AsyncStorage needs one, so there the session isn't persisted.
export const sessionStorage =
	typeof window === 'undefined' ? undefined : AsyncStorage;
