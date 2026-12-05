import { describe, expect, it } from '@jest/globals';
import { toIsoDay } from './date';

describe('toIsoDay', () => {
	it('uses the local day, not the UTC day', () => {
		expect(toIsoDay(new Date(2026, 2, 10, 23, 30))).toBe('2026-03-10');
	});

	it('pads month and day', () => {
		expect(toIsoDay(new Date(2026, 0, 5, 0, 5))).toBe('2026-01-05');
	});
});
