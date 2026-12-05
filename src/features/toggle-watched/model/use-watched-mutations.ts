import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
	readWatchedList,
	updateWatchedList,
	watchedKeys,
} from '@/entities/watched/api/watched-queries';
import { addWatched, deleteWatched } from '../api/watched-actions';
import { insertWatched, removeWatched } from './watched-list';

/** Writes the saved row into the cached list, saving the round trip a refetch would cost. */
export function useAddWatched() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: addWatched,
		onSuccess: movie => {
			updateWatchedList(queryClient, list => insertWatched(list, movie));
		},
	});
}

/** Optimistic: the movie leaves the list at once and comes back if the delete fails. */
export function useRemoveWatched() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: deleteWatched,
		onMutate: async tmdbId => {
			await queryClient.cancelQueries({ queryKey: watchedKeys.all });
			const previous = readWatchedList(queryClient);
			updateWatchedList(queryClient, list => removeWatched(list, tmdbId));
			return { previous };
		},
		onError: (_error, _tmdbId, context) => {
			queryClient.setQueryData(watchedKeys.all, context?.previous);
		},
	});
}
