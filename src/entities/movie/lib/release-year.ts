export function releaseYear(date: string | null): string | null {
	return date ? date.slice(0, 4) : null;
}
