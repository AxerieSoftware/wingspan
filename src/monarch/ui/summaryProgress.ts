import { toCents } from '../../common/money';
import type { Formatter } from './formatter';

/** Monarch's marker that keeps amounts out of its session recordings. */
export const MASKED_CLASS_NAME = 'fs-mask';

export interface SummaryProgress {
	/** "$540 of $1,590". */
	progressText: string;
	/** "$1,050 left", or the finished label. */
	statusText: string;
	isFinished: boolean;
	/** From 0 to 1, for the meter. */
	share: number;
}

/** A line of Monarch's month summary, worded like Monarch's own. Amounts can have either sign. */
export function describeSummaryProgress(amounts: { completed: number; total: number }, finishedLabel: string, formatter: Formatter): SummaryProgress {
	const completed = Math.abs(amounts.completed);
	const total = Math.abs(amounts.total);
	const isFinished = completed > 0 && toCents(completed) >= toCents(total);
	return {
		progressText: `${formatter.wholeMoney(completed)} of ${formatter.wholeMoney(total)}`,
		statusText: isFinished ? finishedLabel : `${formatter.wholeMoney(Math.max(0, total - completed))} left`,
		isFinished,
		share: total ? Math.min(1, completed / total) : 0
	};
}
