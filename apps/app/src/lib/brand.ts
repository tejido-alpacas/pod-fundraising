/**
 * Tejido's logo, as the App's headers show it (the look of tejido.org, December 2026). One place,
 * so the layout's header and every page that draws its own header (FieldPage, the chat) stay the
 * same. The files are in `static/`. The header is navy, so the wordmark is the white one.
 * Rule: the wordmark by default, the avatar only where a project's name takes the room; never
 * the two side by side.
 */

/** The wordmark "tejido". It stands in for the title "Tejido". */
export const LOGO = {
	src: '/tejido-wordmark-white.svg',
	// The file's own proportions (2139 by 1039). The stylesheet sets its height.
	width: 66,
	height: 32,
	standsForTitle: true
} as const;

/** The avatar (a t with two marigold knots), for a header whose title is the project's name. */
export const MARK = { src: '/tejido-avatar.svg', width: 36, height: 36 } as const;

/** The title a header has when it shows the full logo. */
export const BRAND_NAME = 'Tejido';
