const dayFormat = new Intl.DateTimeFormat('en-GB', {
	day: 'numeric',
	month: 'short',
	year: 'numeric',
	timeZone: 'UTC',
});

function pad(value: number): string {
	return String(value).padStart(2, '0');
}

/** "YYYY-MM-DD" of the user's local day, not the UTC day. */
export function toIsoDay(date: Date): string {
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "2026-03-10" → "10 Mar 2026" */
export function formatDay(isoDay: string): string {
	return dayFormat.format(new Date(`${isoDay}T00:00:00Z`));
}
