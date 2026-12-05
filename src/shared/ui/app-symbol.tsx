import { SymbolView } from 'expo-symbols';
import type { SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

export type SymbolName = SymbolViewProps['name'];

/** Icons used in the app: SF Symbol on iOS, Material Symbol on Android and web. */
export const symbols = {
	add: { ios: 'plus.circle', android: 'add_circle', web: 'add_circle' },
	watched: {
		ios: 'checkmark.circle.fill',
		android: 'check_circle',
		web: 'check_circle',
	},
	film: { ios: 'film.stack', android: 'movie', web: 'movie' },
	search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
	error: {
		ios: 'exclamationmark.triangle',
		android: 'error',
		web: 'error',
	},
} as const satisfies Record<string, SymbolName>;

type AppSymbolProps = {
	name: SymbolName;
	size?: number;
	color: ColorValue;
};

export function AppSymbol({ name, size = 24, color }: AppSymbolProps) {
	return <SymbolView name={name} size={size} tintColor={color} />;
}
