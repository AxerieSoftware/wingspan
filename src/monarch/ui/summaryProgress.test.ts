import { describe, expect, it } from 'vitest';
import { Calendar } from '../../common/calendar';
import { Formatter } from './formatter';
import { describeSummaryProgress } from './summaryProgress';

const formatter = new Formatter(new Calendar(() => Temporal.PlainDate.from('2026-10-02')));

describe('describeSummaryProgress', () => {
	it.each([
		{ completed: -540, total: -1590, statusText: '$1,050 left', isFinished: false },
		{ completed: 90.3, total: 90.3 + 1.4e-14, statusText: 'Paid', isFinished: true },
		{ completed: 0, total: 0, statusText: '$0 left', isFinished: false }
	])('$completed of $total reads "$statusText"', ({ completed, total, statusText, isFinished }) => {
		expect(describeSummaryProgress({ completed, total }, 'Paid', formatter)).toMatchObject({ statusText, isFinished });
	});
});
