import { useMutation, useQueryClient } from '@tanstack/react-query';
import { watchedKeys } from '@/entities/watched/api/watched-queries';
import type { WatchedMovie } from '@/entities/watched/model/types';
import { addWatched, deleteWatched } from '../api/watched-actions';
import { insertWatched, removeWatched } from './watched-list';

type ListUpdate = (list: Array<WatchedMovie>) => Array<WatchedMovie>;

/**
 * Applies a saved change to the cached watched list directly,
 * saving the round trip a refetch would cost. No cached list: nothing to update.
 */
function useUpdateWatchedList() {
	const queryClient = useQueryClient();
	return (update: ListUpdate) =>
		queryClient.setQueryData<Array<WatchedMovie>>(watchedKeys.all, list =>
			list ? update(list) : list,
		);
}

export function useAddWatched() {
	const updateList = useUpdateWatchedList();
	return useMutation({
		mutationFn: addWatched,
		onSuccess: movie => {
			updateList(list => insertWatched(list, movie));
		},
	});
}

export function useRemoveWatched() {
	const updateList = useUpdateWatchedList();
	return useMutation({
		mutationFn: deleteWatched,
		onSuccess: (_result, tmdbId) => {
			updateList(list => removeWatched(list, tmdbId));
		},
	});
}
