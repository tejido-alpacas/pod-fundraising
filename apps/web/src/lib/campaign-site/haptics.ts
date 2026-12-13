/**
 * Haptics on the Campaign Site: a short tick when a button or a row is pressed (the rebrand
 * package's interaction.js, mapped onto the site's own classes). Track A owns this file.
 *
 * It uses the browser's Vibration API, which works in Chrome and most browsers on Android.
 * iPhone browsers do not let web pages vibrate; there the visual press is the feedback.
 * A confirming action, a "Give" button on the give page, gets a short double tick.
 * Only feel: nothing here changes what a press does.
 */
const PRESSABLE = '.btn, .tj-btn, .fchip, a.card, .tabbar a, .dd-btn, .menu-btn';
const CONFIRMING = '.give-amounts button';

export function installHaptics(root: Document = document): () => void {
	if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return () => {};
	const onDown = (event: PointerEvent) => {
		if (!(event.target instanceof Element)) return;
		const el = event.target.closest(PRESSABLE);
		if (!el || el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true') return;
		navigator.vibrate(el.matches(CONFIRMING) ? [12, 40, 18] : 10);
	};
	root.addEventListener('pointerdown', onDown, { passive: true });
	return () => root.removeEventListener('pointerdown', onDown);
}
