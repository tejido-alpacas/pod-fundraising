/**
 * The Campaign Site's header categories: one list that feeds both the top bar's panels on a
 * desktop and the phone menu's accordions, as tejido.org builds its own (handoff v7,
 * components/navigation). Each category has a title link, a one-line description, one or two
 * groups of links, and an optional side column.
 */
import type { StringKey } from './i18n/index.ts';

export const ORG_URL = 'https://tejido.org';
/** The campaign builder. Offered in the header only to a signed-in person. */
export const START_HREF = '/campaigns/new';

export interface NavLink {
	key: StringKey;
	href: string;
	/** A page on tejido.org, not on this site. */
	external?: boolean;
}

export interface NavCategory {
	id: 'campaigns' | 'how' | 'tejido';
	/** The category's name, on its button and as its panel's title. */
	key: StringKey;
	/** Where the panel's title leads. */
	title: NavLink;
	blurb: StringKey;
	groups: { label: StringKey; links: NavLink[] }[];
	side?: {
		label: StringKey;
		text: StringKey;
		links: NavLink[];
		/** Shown only to a signed-in person. */
		signedIn?: boolean;
	};
}

export const NAV_CATEGORIES: NavCategory[] = [
	{
		id: 'campaigns',
		key: 'nav_cat_campaigns',
		title: { key: 'nav_cat_campaigns', href: '/explore' },
		blurb: 'nav_campaigns_d',
		groups: [
			{
				label: 'nav_g_help',
				links: [
					{ key: 'x_nav_explore', href: '/explore' },
					{ key: 'nav_needs', href: '/needs' }
				]
			}
		],
		side: {
			label: 'nav_own',
			text: 'nav_own_d',
			links: [{ key: 'start_campaign', href: START_HREF }],
			signedIn: true
		}
	},
	{
		id: 'how',
		key: 'x_about_nav',
		title: { key: 'x_about_nav', href: '/about' },
		blurb: 'nav_how_d',
		groups: [
			{
				label: 'nav_g_basics',
				links: [
					{ key: 'x_about_h1', href: '/about' },
					{ key: 'nav_three_steps', href: '/#steps' }
				]
			},
			{
				label: 'nav_g_safe',
				links: [
					{ key: 'nav_money', href: `${ORG_URL}/money`, external: true },
					{ key: 'nav_trust', href: `${ORG_URL}/trust`, external: true },
					{ key: 'nav_privacy', href: `${ORG_URL}/privacy`, external: true },
					{ key: 'nav_terms', href: `${ORG_URL}/terms`, external: true }
				]
			}
		]
	},
	{
		id: 'tejido',
		key: 'nav_cat_tejido',
		title: { key: 'nav_cat_tejido', href: `${ORG_URL}/#story`, external: true },
		blurb: 'nav_tejido_d',
		groups: [
			{
				label: 'nav_g_tejido',
				links: [
					{ key: 'nav_why', href: `${ORG_URL}/#story`, external: true },
					{ key: 'nav_roadmap', href: `${ORG_URL}/roadmap`, external: true },
					{ key: 'nav_partner', href: `${ORG_URL}/partners`, external: true },
					{ key: 'nav_contact', href: 'mailto:hello@tejido.org' }
				]
			}
		],
		side: {
			label: 'nav_g_org',
			text: 'nav_org_d',
			links: [{ key: 'nav_visit_org', href: ORG_URL, external: true }]
		}
	}
];

/** The footer's four columns, as on tejido.org: the same pages as the header, and Contact. */
export const FOOTER_COLUMNS: { label: StringKey; links: NavLink[] }[] = [
	{
		label: 'nav_cat_campaigns',
		links: [
			{ key: 'x_nav_explore', href: '/explore' },
			{ key: 'nav_needs', href: '/needs' }
		]
	},
	{
		label: 'x_about_nav',
		links: [
			{ key: 'x_about_nav', href: '/about' },
			{ key: 'nav_money', href: `${ORG_URL}/money`, external: true },
			{ key: 'nav_trust', href: `${ORG_URL}/trust`, external: true }
		]
	},
	{
		label: 'nav_cat_tejido',
		links: [
			{ key: 'nav_why', href: `${ORG_URL}/#story`, external: true },
			{ key: 'nav_roadmap', href: `${ORG_URL}/roadmap`, external: true },
			{ key: 'nav_partner', href: `${ORG_URL}/partners`, external: true },
			{ key: 'nav_g_org', href: ORG_URL, external: true }
		]
	}
];
/** The Contact column's links after the email and the place. */
export const FOOTER_CONTACT: NavLink[] = [
	{ key: 'nav_terms', href: `${ORG_URL}/terms`, external: true },
	{ key: 'nav_privacy', href: `${ORG_URL}/privacy`, external: true }
];
export const CONTACT_EMAIL = 'hello@tejido.org';

/** The category holding the page at `path`, or null. tejido.org's pages hold none here. */
export function categoryOf(path: string): NavCategory['id'] | null {
	if (path === '/about') return 'how';
	for (const prefix of ['/explore', '/needs', '/campaigns/', '/give/']) {
		if (path === prefix || path.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`)) {
			return 'campaigns';
		}
	}
	return null;
}
