import type { MonarchNavigator } from '../monarchNavigator';
import { MountedSlot, type SlotContent } from '../mountedSlot';
import { WingspanAttribute } from '../wingspanAttributes';

/** Monarch's header at the top of most of its pages. */
export const PAGE_HEADER_SELECTOR = '[data-external-id="measured-header"]';

/** Wingspan's notes in the header, in the order they're shown. */
const NOTE_ORDER = ['unfiltered', 'syncStatus'] as const;

export type PageHeaderNoteKey = (typeof NOTE_ORDER)[number];

/*
 * The header at the top of most of Monarch's pages: a row with the title and tabs on the left and, on most pages,
 * a column of buttons on the right.
 *
 * +- header -------------------------------------------------------------+
 * | Goals  [Save up] [Pay down]        [ Wingspan's note ] [Manage] [Add] |
 * +----------------------------------------------------------------------+
 *
 * Notes go before the buttons, or in their own column at the right where there are none.
 */
export class PageHeader {
	private readonly notes = new Map<PageHeaderNoteKey, MountedSlot>();

	public constructor(
		private readonly document: Document,
		private readonly navigator: MonarchNavigator
	) {}

	public get path(): string {
		return this.navigator.path;
	}

	/** Shows the note in the header, in `NOTE_ORDER` with Wingspan's other notes, or removes it while the page has no header. */
	public showNote(key: PageHeaderNoteKey, content: SlotContent): void {
		const headerRowEl = this.document.querySelector<HTMLElement>(`${PAGE_HEADER_SELECTOR} > div`);
		if (!headerRowEl) {
			this.removeNote(key);
			return;
		}

		if (!this.notes.get(key)?.hostEl.isConnected) {
			this.removeNote(key);
			this.notes.set(key, MountedSlot.mount(this.document, content, WingspanAttribute.headerNote, { className: 'flex shrink-0 items-center', style: 'margin-right: var(--spacing-xs);' }));
		}

		const noteEls = NOTE_ORDER.flatMap(noteKey => this.notes.get(noteKey)?.hostEl ?? []);
		// Notes placed at the header's end aren't Monarch's columns.
		const monarchColumnEls = [...headerRowEl.children].filter(childEl => !noteEls.includes(childEl as HTMLElement));
		const buttonRowEl = monarchColumnEls.length > 1 ? monarchColumnEls.at(-1)?.firstElementChild : null;
		if (buttonRowEl) {
			const firstEls = [...buttonRowEl.children].slice(0, noteEls.length);
			if (noteEls.some((noteEl, index) => noteEl !== firstEls[index])) buttonRowEl.prepend(...noteEls);
		} else {
			const lastEls = [...headerRowEl.children].slice(-noteEls.length);
			if (noteEls.some((noteEl, index) => noteEl !== lastEls[index])) headerRowEl.append(...noteEls);
		}
	}

	public removeNote(key: PageHeaderNoteKey): void {
		this.notes.get(key)?.remove();
		this.notes.delete(key);
	}
}
