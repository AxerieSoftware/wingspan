import type { CSSProperties } from 'react';
import type { Formatter } from '../../../../monarch/ui/formatter';
import { classNames } from '../../../../monarch/ui/styles';
import { describeSummaryProgress, MASKED_CLASS_NAME } from '../../../../monarch/ui/summaryProgress';
import type { StatementsMonthTotals } from '../services/statementsTotals';

/** `totals` are this month's, as last calculated by the Statements table. */
export interface StatementsSummaryLineProps {
	totals: StatementsMonthTotals;
	formatter: Formatter;
}

const TRACK_STYLE = { '--mds-track-bg-color': 'var(--progress-background)' } as CSSProperties;

/** The Statements line in the month summary, styled like Monarch's Expenses line: how much of this month's statements is paid, and how much is left. */
export function StatementsSummaryLine({ totals, formatter }: StatementsSummaryLineProps) {
	const { paid, left, unknownCount } = totals;
	const due = paid + left;
	if (due === 0 && unknownCount === 0) return <span className="text-sm font-book text-content-secondary">No card payments due this month</span>;

	const { progressText, statusText, isFinished, share } = describeSummaryProgress({ completed: paid, total: due }, 'Paid', formatter);
	const isAllPaid = isFinished && !unknownCount;
	const unknownText = `${formatter.wholeMoney(left)} left + ${unknownCount} unknown`;
	return (
		<div className="flex w-full flex-col gap-xs">
			<div
				role="meter"
				aria-label="Statements paid"
				aria-valuemin={0}
				aria-valuemax={due}
				aria-valuenow={paid}
				aria-valuetext={formatter.percent(share)}
				data-mds="meter"
				className="relative flex h-2 w-full rounded-sm"
			>
				<div data-mds="meter-track" className="relative flex size-full overflow-hidden rounded-sm bg-(--mds-track-bg-color)" style={TRACK_STYLE}>
					<div className="h-full shrink-0 bg-progress-success" style={{ width: `${share * 100}%` }} />
				</div>
			</div>
			<div className="flex w-full items-center justify-between gap-xs">
				<span className={classNames('text-sm font-book text-content-secondary', MASKED_CLASS_NAME)}>{progressText}</span>
				<span className={classNames('text-xs font-book', MASKED_CLASS_NAME, isAllPaid ? 'text-content-success' : 'text-content-secondary')}>{unknownCount ? unknownText : statusText}</span>
			</div>
		</div>
	);
}
