import type { MonarchNavigator } from '../monarchNavigator';
import { MountedSlot, type SlotContent } from '../mountedSlot';
import { WingspanAttribute } from '../wingspanAttributes';

const ACCOUNTS_PATH = '/accounts';
/** Scoped to Accounts' header, since the page Monarch is leaving, like Transactions, can still show its own filter. */
const FILTER_BUTTON_SELECTOR = '[data-external-id="accounts-header-controls"] [data-external-id="business-entity-filter-button"] button';
const FILTER_OPTION_SELECTOR = '[data-mds="menu-checkbox-item"]';
const filterMenuSelector = (buttonEl: HTMLElement) => `[data-mds="menu-popup"][aria-labelledby=${JSON.stringify(buttonEl.id)}]`;
const HOUSEHOLD_OPTION = 'Household';
/** Monarch's label for its filter while nothing is chosen, so every account shows. */
const UNFILTERED_LABEL = 'Business';
/** If the menu hasn't opened and closed by then, Monarch changed it; give up and leave the page as Monarch shows it. */
const PICK_TIMEOUT_MS = 2000;
/** One card per group of accounts, like Loans or Credit Cards, titled with the group's name. */
const GROUP_TITLE_SELECTOR = '[data-external-id="account-group-card"] [class*="group/account-group"] span[data-mds="text"]:first-child';
/** Each account's row holds an overlay link to its page; its name sits over a second line of details, like the account's type. */
const accountRowSelector = (accountId: string) => `[data-external-id="account-group-card"] [data-mds="link-overlay"]:has(> a[href$="/accounts/details/${CSS.escape(accountId)}"])`;
const ROW_DETAILS_LINE_SELECTOR = '.min-w-24 > :nth-child(2)';

export type HouseholdPick = 'waiting' | 'done';

/*
 * Monarch's Accounts page: /accounts. Its business filter is the page's own state: a link can open it on a business,
 * but nothing opens it on Household, so Household is picked in Monarch's own filter menu.
 *
 * [Sort] [Business v] [Filters] [Refresh all] [+ Add account]
 *         +------------------+
 *         | Contoso Pottery  |
 *         | Household        |
 *         +------------------+
 */
export class AccountsPage {
	private readonly groupNotes = new Map<string, MountedSlot>();
	private readonly accountNotes = new Map<string, MountedSlot>();
	private openedAt: number | null = null;
	private hasPicked = false;
	private hidingStyleEl: HTMLStyleElement | null = null;

	public constructor(
		private readonly window: Window,
		private readonly navigator: MonarchNavigator
	) {}

	public get isActive(): boolean {
		return this.navigator.isUnder(ACCOUNTS_PATH);
	}

	/** Whether this visit came from a link that already picked businesses, like Monarch's P&L. */
	public get hasChosenBusinesses(): boolean {
		const state: unknown = this.window.history.state;
		const userState = state && typeof state === 'object' && 'usr' in state ? state.usr : null;
		return !!userState && typeof userState === 'object' && 'businessEntityIds' in userState;
	}

	public open(): void {
		this.navigator.navigateTo(ACCOUNTS_PATH);
	}

	/**
	 * Picks Household in Monarch's business filter, out of sight, leaving an existing choice alone. Monarch opens its
	 * menu a frame after the click and fades it out when it closes, so this runs again on each sync until it's gone.
	 */
	public pickHousehold(): HouseholdPick {
		const document = this.window.document;
		const buttonEl = document.querySelector<HTMLElement>(FILTER_BUTTON_SELECTOR);
		if (!buttonEl) return 'waiting';

		if (this.openedAt === null) {
			if (labelOf(buttonEl) !== UNFILTERED_LABEL) return 'done';
			this.hidingStyleEl = document.createElement('style');
			this.hidingStyleEl.textContent = `${filterMenuSelector(buttonEl)} { visibility: hidden !important; }`;
			document.head.append(this.hidingStyleEl);
			this.openedAt = Date.now();
			buttonEl.click();
			return 'waiting';
		}

		const menuEl = document.querySelector<HTMLElement>(filterMenuSelector(buttonEl));
		if (menuEl && !this.hasPicked) {
			this.hasPicked = true;
			const optionEl = [...menuEl.querySelectorAll<HTMLElement>(FILTER_OPTION_SELECTOR)].find(menuOptionEl => labelOf(menuOptionEl) === HOUSEHOLD_OPTION);
			optionEl?.click();
			// Monarch's menu stays open after a choice, and closes from its button.
			buttonEl.click();
			return 'waiting';
		}

		const isClosed = this.hasPicked && !menuEl;
		if (!isClosed && Date.now() - this.openedAt < PICK_TIMEOUT_MS) return 'waiting';
		this.cancel();
		return 'done';
	}

	/** Puts Wingspan's note in each named group's header, after Monarch's change over time. Removes the notes of other groups. */
	public showGroupNotes(contentByGroupName: ReadonlyMap<string, SlotContent>): void {
		this.showGroupNotesCore(contentByGroupName);
	}

	public removeGroupNotes(): void {
		this.showGroupNotesCore(new Map());
	}

	/** Puts Wingspan's note first on each account's second line, under its name, where Monarch says an account is disconnected. Removes the notes of other accounts. */
	public showAccountNotes(contentByAccountId: ReadonlyMap<string, SlotContent>): void {
		for (const [accountId, note] of this.accountNotes) {
			if (contentByAccountId.has(accountId) && note.hostEl.isConnected) continue;
			note.remove();
			this.accountNotes.delete(accountId);
		}
		if (!this.isActive) return;

		for (const [accountId, content] of contentByAccountId) {
			const lineEl = this.window.document.querySelector(accountRowSelector(accountId))?.querySelector<HTMLElement>(ROW_DETAILS_LINE_SELECTOR);
			if (!lineEl) continue;
			let note = this.accountNotes.get(accountId);
			if (!note) {
				note = MountedSlot.mount(this.window.document, content, WingspanAttribute.accountNote, { tagName: 'span', className: 'flex items-center gap-xs' });
				this.accountNotes.set(accountId, note);
			}
			if (note.hostEl !== lineEl.firstElementChild) lineEl.prepend(note.hostEl);
		}
	}

	public removeAccountNotes(): void {
		this.showAccountNotes(new Map());
	}

	/** Stops a pick in progress and stops hiding Monarch's menu. */
	public cancel(): void {
		this.openedAt = null;
		this.hasPicked = false;
		this.hidingStyleEl?.remove();
		this.hidingStyleEl = null;
	}

	private showGroupNotesCore(contentByGroupName: ReadonlyMap<string, SlotContent>): void {
		const headerElsByGroupName = new Map<string, HTMLElement>();
		if (this.isActive) {
			for (const titleEl of this.window.document.querySelectorAll<HTMLElement>(GROUP_TITLE_SELECTOR)) {
				if (titleEl.parentElement) headerElsByGroupName.set(titleEl.textContent?.trim() ?? '', titleEl.parentElement);
			}
		}

		for (const [groupName, note] of this.groupNotes) {
			if (contentByGroupName.has(groupName) && headerElsByGroupName.has(groupName)) continue;
			note.remove();
			this.groupNotes.delete(groupName);
		}

		for (const [groupName, content] of contentByGroupName) {
			const headerEl = headerElsByGroupName.get(groupName);
			if (!headerEl) continue;
			let note = this.groupNotes.get(groupName);
			if (!note) {
				note = MountedSlot.mount(this.window.document, content, WingspanAttribute.accountGroupNote, { tagName: 'span', className: 'flex items-center gap-2xs' });
				this.groupNotes.set(groupName, note);
			}
			if (note.hostEl !== headerEl.lastElementChild) headerEl.append(note.hostEl);
		}
	}
}

/** The element's text without the icon-font glyphs Monarch puts in its buttons. */
function labelOf(element: Element): string {
	return (element.textContent ?? '').replace(/[^\p{L}\p{N}\s]/gu, '').trim();
}
