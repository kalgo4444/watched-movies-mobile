import { Color } from 'expo-router';
import { useColorScheme } from 'react-native';
import type { ColorValue } from 'react-native';

type ThemeColors = {
	text: ColorValue;
	secondaryText: ColorValue;
	background: ColorValue;
	card: ColorValue;
	border: ColorValue;
	/** Text field outline: stronger than `border`, so empty fields stay visible. */
	fieldBorder: ColorValue;
	tint: ColorValue;
	/** Text and icons drawn on a `tint` background. */
	onTint: ColorValue;
	destructive: ColorValue;
	/** Rating stars. */
	rating: ColorValue;
};

type WebColors = Record<keyof ThemeColors, string>;

const webLight: WebColors = {
	text: '#11181C',
	secondaryText: '#687076',
	background: '#FFFFFF',
	card: '#F2F2F7',
	border: '#D1D1D6',
	fieldBorder: '#AEAEB2',
	// Matches the @expo/ui web button, so links and buttons share one blue.
	tint: '#007AFF',
	onTint: '#FFFFFF',
	destructive: '#D92D20',
	rating: '#E0A100',
};

const webDark: WebColors = {
	text: '#ECEDEE',
	secondaryText: '#9BA1A6',
	background: '#000000',
	card: '#1C1C1E',
	border: '#38383A',
	fieldBorder: '#636366',
	tint: '#0A84FF',
	onTint: '#FFFFFF',
	destructive: '#FF6B5E',
	rating: '#FFD60A',
};

// System colors adapt to light/dark, contrast settings and (Android 12+) wallpaper.
const ios: ThemeColors = {
	text: Color.ios.label,
	secondaryText: Color.ios.secondaryLabel,
	background: Color.ios.systemBackground,
	card: Color.ios.secondarySystemBackground,
	border: Color.ios.separator,
	fieldBorder: Color.ios.systemGray3,
	tint: Color.ios.systemBlue,
	onTint: '#FFFFFF',
	destructive: Color.ios.systemRed,
	rating: Color.ios.systemYellow,
};

const android: ThemeColors = {
	text: Color.android.dynamic.onSurface,
	secondaryText: Color.android.dynamic.onSurfaceVariant,
	background: Color.android.dynamic.surface,
	card: Color.android.dynamic.surfaceVariant,
	border: Color.android.dynamic.outlineVariant,
	fieldBorder: Color.android.dynamic.outline,
	tint: Color.android.dynamic.primary,
	onTint: Color.android.dynamic.onPrimary,
	destructive: Color.android.dynamic.error,
	rating: Color.android.dynamic.tertiary,
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const radius = { sm: 8, md: 12, lg: 16 } as const;

/** Over a poster: the same on light and dark themes. */
export const scrim = {
	background: 'rgba(0, 0, 0, 0.6)',
	text: '#FFFFFF',
} as const;

/** Lifts a single large poster off the backdrop (not for list cells). */
export const posterShadow = '0px 6px 16px rgba(0, 0, 0, 0.3)';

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
