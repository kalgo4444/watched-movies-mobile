import { Color } from 'expo-router';
import { useColorScheme } from 'react-native';
import type { ColorValue } from 'react-native';

type ThemeColors = {
	text: ColorValue;
	secondaryText: ColorValue;
	background: ColorValue;
	card: ColorValue;
	border: ColorValue;
	tint: ColorValue;
	destructive: ColorValue;
};

type WebColors = Record<keyof ThemeColors, string>;

const webLight: WebColors = {
	text: '#11181C',
	secondaryText: '#687076',
	background: '#FFFFFF',
	card: '#F2F2F7',
	border: '#D1D1D6',
	// Matches the @expo/ui web button, so links and buttons share one blue.
	tint: '#007AFF',
	destructive: '#D92D20',
};

const webDark: WebColors = {
	text: '#ECEDEE',
	secondaryText: '#9BA1A6',
	background: '#000000',
	card: '#1C1C1E',
	border: '#38383A',
	tint: '#0A84FF',
	destructive: '#FF6B5E',
};

// System colors adapt to light/dark, contrast settings and (Android 12+) wallpaper.
const ios: ThemeColors = {
	text: Color.ios.label,
	secondaryText: Color.ios.secondaryLabel,
	background: Color.ios.systemBackground,
	card: Color.ios.secondarySystemBackground,
	border: Color.ios.separator,
	tint: Color.ios.systemBlue,
	destructive: Color.ios.systemRed,
};

const android: ThemeColors = {
	text: Color.android.dynamic.onSurface,
	secondaryText: Color.android.dynamic.onSurfaceVariant,
	background: Color.android.dynamic.surface,
	card: Color.android.dynamic.surfaceVariant,
	border: Color.android.dynamic.outlineVariant,
	tint: Color.android.dynamic.primary,
	destructive: Color.android.dynamic.error,
};

/** Native semantic colors on iOS/Android; hex fallbacks on web. */
export function useThemeColors(): ThemeColors {
	// Subscribing re-renders on theme changes, which Android colors need.
	const scheme = useColorScheme();
	if (process.env.EXPO_OS === 'ios') {
		return ios;
	}
	if (process.env.EXPO_OS === 'android') {
		return android;
	}
	return scheme === 'dark' ? webDark : webLight;
}
