import { MONTH_NAMES } from '../monarchText';

/** A section card's test id is this prefix and the section's name. */
export const SECTION_CARD_TEST_ID_PREFIX = 'recurring-section-card-';
/** A section's scroll area test id is this prefix and the section's name. */
export const SECTION_SCROLL_TEST_ID_PREFIX = 'recurring-section-scroll-';

export const RECURRING_V2_SELECTORS = {
	monthTitle: 'h1[data-external-id="recurring-list-title"]',
	sectionCard: `[data-testid^="${SECTION_CARD_TEST_ID_PREFIX}"]`,
	sectionScroll: `[data-testid^="${SECTION_SCROLL_TEST_ID_PREFIX}"]`,
	sectionRows: `[data-testid^="${SECTION_SCROLL_TEST_ID_PREFIX}"] > div`,
	headerGrid: '[data-external-id="recurring-section-list-header"] .grid',
	sectionTitle: '.text-lg',
	sectionCount: '.text-lg + span',
	rowButton: '[role="button"]',
	monarchRow: '[role="button"][data-selected]',
	rowName: '[data-mds="text"].block, span.block',
	rowSubtitle: '.flex-col > span:last-child',
	rowStatus: '[data-external-id="status-copy-text"]',
	rowMenuButton: '[data-external-id="recurring-section-row-menu"] button',
	comingSoon: '[data-external-id="recurring-coming-soon-content"]',
	sidebar: '[data-testid="recurring-tab-sidebar"]',
	summary: '[data-testid="recurring-tab-summary"]',
	summarySection: '[data-external-id="summary-card-section"]',
	summaryLine: '[data-external-id="recurring-summary-card-meter"]',
	summaryLineTitle: '[data-external-id="recurring-summary-row-title"]',
	summaryStatus: '[data-external-id="recurring-summary-status"]',
	summaryText: '[data-mds="text"]',
	meter: '[role="meter"]',
	meterTrack: '[data-external-id="progress-track"]',
	meterBar: '[data-external-id="progress-track"] > div',
	inactiveFooter: '[data-external-id="recurring-section-inactive-footer"]',
	detailPanel: '[data-external-id="recurrence-group-detail-panel-view"]',
	detailMetaRow: '[data-external-id="detail-panel-meta-list"] > [data-external-id="mds-data-list-item"]',
	closeButton: '[data-external-id="mds-close-button"]',
	dialog: '[data-mds="dialog"]',
	dialogWash: '[data-mds="dialog-wash"]',
	dialogCloseTrigger: '[data-mds="dialog-close-trigger"]',
	addDialogFooter: '[data-external-id="add-recurring-group-footer"]',
	addDialogMerchantField: '[data-external-id="recurring-group-merchant-field"]'
} as const;

/** A cell holding only an amount, e.g. "$1,450.00" or "+$3,200.00". */
export const AMOUNT_CELL_PATTERN = /^[+-]?\$([\d,]+(?:\.\d+)?)$/;

/** A month and day in a row's status text, e.g. "Paid Sep 14" or "Sep 30". */
export const STATUS_DATE_PATTERN = new RegExp(`\\b(${MONTH_NAMES.join('|')}) (\\d{1,2})\\b`);
