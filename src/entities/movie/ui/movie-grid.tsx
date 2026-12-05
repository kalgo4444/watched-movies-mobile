import type { ReactElement } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import type { FlatListProps } from 'react-native';

type MovieGridProps<T> = Pick<
	FlatListProps<T>,
	| 'data'
	| 'keyExtractor'
	| 'ListEmptyComponent'
	| 'ListFooterComponent'
	| 'ListHeaderComponent'
	| 'onEndReached'
	| 'refreshControl'
	| 'style'
> & {
	renderCard: (item: T) => ReactElement;
};

/** Two-column grid of movie cards, shared by My movies and Search. */
export function MovieGrid<T>({ renderCard, ...listProps }: MovieGridProps<T>) {
	return (
		<FlatList
			{...listProps}
			contentInsetAdjustmentBehavior='automatic'
			keyboardDismissMode='on-drag'
			contentContainerStyle={styles.content}
			numColumns={2}
			onEndReachedThreshold={0.5}
			// About three rows fill the screen; render little more than that.
			initialNumToRender={6}
			windowSize={7}
			renderItem={({ item }) => (
				<View style={styles.cell}>{renderCard(item)}</View>
			)}
		/>
	);
}

const styles = StyleSheet.create({
	// flexGrow lets an empty-state component fill and center in the screen.
	content: { flexGrow: 1, padding: 6 },
	cell: { width: '50%', padding: 6 },
});
