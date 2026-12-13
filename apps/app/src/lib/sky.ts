/**
 * Navy to sky: where the App's background turns from navy to sky blue on this page.
 *
 * The turn always happens behind a card, because a glass card is readable on either colour
 * while text straight on the background is not. This picks that card, puts the turn behind it
 * (the --sky-from and --sky-to properties of the screen, read by packages/ui/src/field-app.css),
 * and marks what comes after it data-zone="sky" so it takes the sky's dark text and white glass.
 *
 * - On the chat, the card is the reply box: the conversation stays on navy.
 * - Elsewhere, it is the first card that reaches past the middle of the first screen.
 * - With no such card, the turn happens in the empty space below the page's last block, so
 *   everything with words in it stays on navy.
 *
 * Only looks: nothing here reads or changes what a page says or does.
 */

/** The blocks that count as cards: one glass surface each. */
const CARDS = [
	'.tj-card',
	'.tj-msrows',
	'.tj-inform',
	'.tj-banner',
	'.tj-upload',
	'.tj-attach',
	'.tj-picker',
	'.tj-mscard',
	'.tj-review',
	'.app-tasks',
	'.tj-kv'
].join(', ');

const SKY = 'sky';

function clear(screen: HTMLElement): void {
	for (const el of screen.querySelectorAll('[data-zone]')) el.removeAttribute('data-zone');
	screen.style.removeProperty('--sky-from');
	screen.style.removeProperty('--sky-to');
}

/** Marks every block below the turn as sky, descending only into the block holding the card. */
function markAfter(container: Element, card: Element, turn: number): void {
	for (const child of container.children) {
		if (child.contains(card) && child !== card) {
			markAfter(child, card, turn);
		} else if (child !== card && child.getBoundingClientRect().top >= turn) {
			child.setAttribute('data-zone', SKY);
		}
	}
}

function pickCard(page: Element): Element | null {
	const composer = page.querySelector('.tj-composer');
	if (composer) return composer;
	const middle = window.innerHeight / 2;
	for (const card of page.querySelectorAll(CARDS)) {
		const box = card.getBoundingClientRect();
		if (box.height > 0 && box.bottom + window.scrollY > middle) return card;
	}
	return null;
}

function place(screen: HTMLElement): void {
	clear(screen);
	const page = screen.querySelector('.tj-fieldpage') ?? screen.querySelector('main');
	if (!page) return;
	const top = screen.getBoundingClientRect().top;
	const set = (from: number, to: number) => {
		screen.style.setProperty('--sky-from', `${Math.round(from - top)}px`);
		screen.style.setProperty('--sky-to', `${Math.round(to - top)}px`);
	};
	const card = pickCard(page);
	if (!card) {
		// No card to turn behind: turn below the last block, where there is no text.
		const blocks = [...page.children].filter((el) => !el.classList.contains('app-dock'));
		const last = blocks.at(-1);
		if (!last) return;
		const end = last.getBoundingClientRect().bottom + 24;
		set(end, end + 260);
		return;
	}
	const box = card.getBoundingClientRect();
	// On the chat the reply box is itself on the sky, with nothing below it to mark.
	if (card.classList.contains('tj-composer')) {
		set(box.top - 120, box.bottom);
		return;
	}
	set(box.top, box.bottom);
	markAfter(page, card, box.bottom);
}

/**
 * Keeps the turn in place while the page changes size or content (the chat grows, a list
 * loads). Call once from the root layout; it returns the function that stops it.
 */
export function installSky(screen: HTMLElement): () => void {
	let frame = 0;
	const schedule = () => {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(() => place(screen));
	};
	const resize = new ResizeObserver(schedule);
	resize.observe(screen);
	const changes = new MutationObserver((records) => {
		// Our own data-zone marks are changes too: ignore those.
		if (records.some((r) => r.type !== 'attributes' || r.attributeName !== 'data-zone')) schedule();
	});
	changes.observe(screen, { childList: true, subtree: true });
	window.addEventListener('resize', schedule);
	schedule();
	return () => {
		cancelAnimationFrame(frame);
		resize.disconnect();
		changes.disconnect();
		window.removeEventListener('resize', schedule);
	};
}
