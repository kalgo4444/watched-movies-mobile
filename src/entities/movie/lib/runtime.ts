export function formatRuntime(minutes: number | null): string | null {
	if (!minutes) {
		return null;
	}
	const hours = Math.floor(minutes / 60);
	return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}
