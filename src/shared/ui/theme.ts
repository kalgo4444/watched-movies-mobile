import { useColorScheme } from 'react-native';

type ThemeColors = {
	text: string;
	secondaryText: string;
	background: string;
	card: string;
	border: string;
	tint: string;
	destructive: string;
};

const light: ThemeColors = {
	text: '#11181C',
	secondaryText: '#687076',
	background: '#FFFFFF',
	card: '#F2F2F7',
	border: '#D1D1D6',
	tint: '#208AEF',
	destructive: '#D92D20',
};

const dark: ThemeColors = {
	text: '#ECEDEE',
	secondaryText: '#9BA1A6',
	background: '#000000',
	card: '#1C1C1E',
	border: '#38383A',
	tint: '#4DA3F7',
	destructive: '#FF6B5E',
};

export function useThemeColors(): ThemeColors {
	return useColorScheme() === 'dark' ? dark : light;
}
