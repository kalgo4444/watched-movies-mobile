import { isValidTmdbId } from '@/entities/movie/model/movie-id';

export type AddWatchedInput = {
	tmdbId: number;
	/** "YYYY-MM-DD" */
	watchedAt: string;
	myRating: number | null;
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

/** A real calendar day, at most one day ahead of UTC to allow for time zones. */
function isValidWatchedAt(value: string): boolean {
	if (!DATE_PATTERN.test(value)) {
		return false;
	}
	const date = new Date(`${value}T00:00:00Z`);
	if (Number.isNaN(date.getTime())) {
		return false;
	}
	if (date.toISOString().slice(0, 10) !== value) {
		return false;
	}
	return date.getTime() <= Date.now() + DAY_MS;
}

function isValidRating(value: number): boolean {
	return Number.isInteger(value) && value >= 1 && value <= 10;
}

/** Request bodies are attacker-controlled, so parse them from `unknown`. */
export function parseAddWatchedInput(input: unknown): AddWatchedInput | string {
	if (typeof input !== 'object' || input === null) {
		return 'Invalid input';
	}
	const tmdbId = 'tmdbId' in input ? input.tmdbId : undefined;
	const watchedAt = 'watchedAt' in input ? input.watchedAt : undefined;
	const myRating = 'myRating' in input ? input.myRating : undefined;
	if (!isValidTmdbId(tmdbId)) {
		return 'Invalid movie id';
	}
	if (typeof watchedAt !== 'string' || !isValidWatchedAt(watchedAt)) {
		return 'Invalid date';
	}
	if (
		myRating !== null &&
		(typeof myRating !== 'number' || !isValidRating(myRating))
	) {
		return 'Rating must be between 1 and 10';
	}
	return { tmdbId, watchedAt, myRating };
}
