import { StyleOverrides } from '../../ui/styleOverrides';
import { MASKED_CLASS_NAME } from '../../ui/summaryProgress';
import { copyMonarchElement } from '../monarchCopy';
import { WingspanAttribute } from '../wingspanAttributes';
import type { RecurringV2Item } from './models/recurringV2Item';
import type { RecurringV2Row } from './recurringV2Row';
import { findSectionCountEl, type RecurringV2SectionCard } from './recurringV2SectionCards';
import { RECURRING_V2_SELECTORS as SELECTORS } from './recurringV2Selectors';

/** A line of the month summary as Wingspan shows it: the texts under its progress meter, and the progress. */
export interface RecurringV2SummaryLine {
	progressText: string;
	statusText: string;
	statusTone: 'secondary' | 'success';
	/** From 0 to 1, how full the meter is. */
	share: number;
	shareText: string;
}

export type RecurringV2Summary = Record<'expense' | 'income', RecurringV2SummaryLine>;

export interface RecurringV2FilteredSection {
	card: RecurringV2SectionCard;
	rows: RecurringV2Row[];
}

const SUMMARY_LABELS = { expense: 'Expenses', income: 'Income' } as const;
const INACTIVE_FOOTER_PATTERN = /^(Show|Hide) (\d+) inactive (.+)$/;

/**
 * Hides some of Monarch's rows and updates the section counts and month summary to match. Monarch's own counts and
 * summary lines stay in the page, hidden, next to copies Wingspan keeps updated.
 */
export class RecurringV2EntityFilter {
	private readonly hiddenStyles = new StyleOverrides();
	private readonly textStyles = new StyleOverrides();
	private readonly summaryStyles = new StyleOverrides();
	private readonly ownTextEls = new Map<HTMLElement, HTMLElement>();
	private hiddenEls: ReadonlySet<HTMLElement> = new Set();
	private readonly ownSummaryEls = new Map<keyof RecurringV2Summary, HTMLElement>();

	public constructor(private readonly document: Document) {}

	/**
	 * `hiddenInactiveCount` gives, for the type in a section's "Show 15 inactive expenses" button, how many of those
	 * inactive items are hidden. Monarch doesn't render them until they're expanded, so they can't be counted from the page.
	 */
	public showOnly(sections: RecurringV2FilteredSection[], isShown: (item: RecurringV2Item) => boolean, hiddenInactiveCount: (kind: string) => number): void {
		const hiddenEls = new Set<HTMLElement>();
		const replacedEls = new Set<HTMLElement>();
		const hide = (targetEl: HTMLElement) => {
			this.hiddenStyles.set(targetEl, 'display', 'none');
			hiddenEls.add(targetEl);
		};

		for (const { card, rows } of sections) {
			const monarchRows = rows.filter(row => !row.isWingspanRow);
			const countEl = findSectionCountEl(card.cardEl);
			// Monarch's count leaves out the inactive items behind the footer, which are listed last once expanded.
			const listedCount = Number.parseInt(countEl?.textContent ?? '', 10);
			let shownListedCount = 0;
			let isAnyRowShown = rows.length > monarchRows.length;
			monarchRows.forEach((row, index) => {
				if (!isShown(row)) return hide(row.rowEl);
				isAnyRowShown = true;
				if (index < listedCount) shownListedCount++;
			});

			const footer = this.inactiveFooter(card.cardEl, hiddenInactiveCount);
			if (footer?.shownCount === 0) hide(footer.footerEl);
			else if (footer) {
				this.showOwnText(footer.labelEl, footer.label, WingspanAttribute.entityInactiveLabel);
				replacedEls.add(footer.labelEl);
			}
			if (!isAnyRowShown && !footer?.shownCount) hide(card.cardEl);
			if (countEl && Number.isFinite(listedCount)) {
				this.showOwnText(countEl, String(shownListedCount), WingspanAttribute.entityCount);
				replacedEls.add(countEl);
			}
		}

		this.hiddenStyles.restoreExcept(hiddenEls);
		this.hiddenEls = hiddenEls;
		this.textStyles.restoreExcept(replacedEls);
		for (const [monarchEl, ownEl] of this.ownTextEls) {
			if (replacedEls.has(monarchEl)) continue;
			ownEl.remove();
			this.ownTextEls.delete(monarchEl);
		}
	}

	public hides(targetEl: HTMLElement): boolean {
		return this.hiddenEls.has(targetEl);
	}

	/**
	 * Puts Wingspan's copy of each summary section before Monarch's and hides Monarch's. Grouped by category or status,
	 * Monarch's section has a line for each group, and Wingspan's has only the total.
	 */
	public showSummary(summary: RecurringV2Summary): void {
		const sectionEls = [...this.document.querySelectorAll<HTMLElement>(`${SELECTORS.summary} ${SELECTORS.summarySection}`)].filter(
			sectionEl => !sectionEl.hasAttribute(WingspanAttribute.entitySummary)
		);
		for (const line of ['expense', 'income'] as const) {
			const monarchSectionEl = sectionEls.find(sectionEl => sectionEl.querySelector(SELECTORS.summaryText)?.textContent?.trim() === SUMMARY_LABELS[line]);
			if (!monarchSectionEl) {
				this.removeSummaryLine(line);
				continue;
			}

			let ownSectionEl = this.ownSummaryEls.get(line);
			if (!ownSectionEl?.isConnected) {
				ownSectionEl = this.copySummarySection(monarchSectionEl, SUMMARY_LABELS[line]);
				ownSectionEl.setAttribute(WingspanAttribute.entitySummary, line);
				this.ownSummaryEls.set(line, ownSectionEl);
			}
			// Before Monarch's, so the first section is still the first child, which Monarch gives no line above.
			if (ownSectionEl.nextElementSibling !== monarchSectionEl) monarchSectionEl.before(ownSectionEl);
			this.summaryStyles.set(monarchSectionEl, 'display', 'none');
			this.fillSummaryLine(ownSectionEl, summary[line]);
		}
	}

	/** Removes Wingspan's summary lines and shows Monarch's again. */
	public removeSummary(): void {
		for (const line of [...this.ownSummaryEls.keys()]) this.removeSummaryLine(line);
		this.summaryStyles.restore();
	}

	/** Shows every row, count and summary line as Monarch has them. */
	public remove(): void {
		this.hiddenStyles.restore();
		this.hiddenEls = new Set();
		this.textStyles.restore();
		for (const ownEl of this.ownTextEls.values()) ownEl.remove();
		this.ownTextEls.clear();
		this.removeSummary();
	}

	private inactiveFooter(cardEl: HTMLElement, hiddenInactiveCount: (kind: string) => number): { footerEl: HTMLElement; labelEl: HTMLElement; label: string; shownCount: number } | null {
		const footerEl = cardEl.querySelector<HTMLElement>(SELECTORS.inactiveFooter);
		const labelEl = footerEl?.querySelector<HTMLElement>(SELECTORS.summaryText);
		const [, action, count, kind = ''] = INACTIVE_FOOTER_PATTERN.exec(labelEl?.textContent?.trim() ?? '') ?? [];
		if (!footerEl || !labelEl || !count) return null;

		const shownCount = Math.max(0, Number(count) - hiddenInactiveCount(kind));
		return { footerEl, labelEl, label: `${action} ${shownCount} inactive ${kind}`, shownCount };
	}

	/** Adds a copy of Monarch's element next to it with Wingspan's text, and hides Monarch's. */
	private showOwnText(monarchEl: HTMLElement, text: string, ownAttribute: string): void {
		let ownEl = this.ownTextEls.get(monarchEl);
		if (!ownEl?.isConnected) {
			ownEl = this.document.createElement('span');
			ownEl.className = monarchEl.className;
			ownEl.setAttribute(ownAttribute, '');
			this.ownTextEls.set(monarchEl, ownEl);
		}
		if (ownEl.previousElementSibling !== monarchEl) monarchEl.after(ownEl);
		if (ownEl.textContent !== text) ownEl.textContent = text;
		this.textStyles.set(monarchEl, 'display', 'none');
	}

	private removeSummaryLine(line: keyof RecurringV2Summary): void {
		this.ownSummaryEls.get(line)?.remove();
		this.ownSummaryEls.delete(line);
	}

	/** A copy with only the section's first line, titled with the section's label. */
	private copySummarySection(monarchSectionEl: HTMLElement, label: string): HTMLElement {
		const sectionEl = copyMonarchElement(monarchSectionEl);
		const lineEl = sectionEl.querySelector<HTMLElement>(SELECTORS.summaryLine);
		if (lineEl) sectionEl.replaceChildren(lineEl);

		const titleTextEl = lineEl?.querySelector<HTMLElement>(`${SELECTORS.summaryLineTitle} ${SELECTORS.summaryText}`);
		if (titleTextEl) titleTextEl.textContent = label;

		const statusEl = lineEl?.querySelector(SELECTORS.summaryStatus);
		statusEl?.classList.add(MASKED_CLASS_NAME);
		statusEl?.previousElementSibling?.classList.add(MASKED_CLASS_NAME);

		// Monarch's track has a bar for what's paid and one for what's overdue, or neither.
		const barEl = this.document.createElement('div');
		barEl.className = 'h-full shrink-0 bg-progress-success';
		lineEl?.querySelector(SELECTORS.meterTrack)?.replaceChildren(barEl);
		return sectionEl;
	}

	/** The copy's progress meter for what's been paid or received, and the texts under it. */
	private fillSummaryLine(sectionEl: HTMLElement, line: RecurringV2SummaryLine): void {
		const statusEl = sectionEl.querySelector<HTMLElement>(SELECTORS.summaryStatus);
		setText(statusEl?.previousElementSibling, line.progressText);
		setText(statusEl, line.statusText);
		statusEl?.classList.toggle('text-content-secondary', line.statusTone === 'secondary');
		statusEl?.classList.toggle('text-content-success', line.statusTone === 'success');

		const meterEl = sectionEl.querySelector<HTMLElement>(SELECTORS.meter);
		if (!meterEl) return;
		meterEl.setAttribute('aria-valuenow', String(line.share));
		meterEl.setAttribute('aria-valuemax', '1');
		meterEl.setAttribute('aria-valuetext', line.shareText);
		const barEl = meterEl.querySelector<HTMLElement>(SELECTORS.meterBar);
		if (barEl) barEl.style.width = `${line.share * 100}%`;
	}
}

function setText(textEl: Element | null | undefined, text: string): void {
	if (textEl && textEl.textContent !== text) textEl.textContent = text;
}
