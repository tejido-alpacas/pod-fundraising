// Draws the Campaign Site's frame (the root layout) on the server, as a signed-in person and as
// a signed-out visitor sees it. Nothing here reaches the network.
import { LANGS, t } from '#lib/campaign-site/i18n/index.ts';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';
import Layout from './+layout.svelte';

// The frame asks SvelteKit which page it is on. Outside a running app there is none, so the
// test says: the About page.
vi.mock('$app/state', () => ({
	page: { url: new URL('http://localhost/about'), route: { id: '/(campaign-site)/about' } }
}));
vi.mock('$app/navigation', () => ({ afterNavigate: () => {} }));

const children = createRawSnippet(() => ({ render: () => '<p>the page</p>' }));

function frame(lang: (typeof LANGS)[number], donorEmail: string | null): string {
	return render(Layout, { props: { data: { lang, donorEmail }, params: {}, children } }).body;
}

/** Every link to the campaign builder in the frame, as its label, without its markup. */
function startLinks(body: string): string[] {
	return [...body.matchAll(/<a[^>]*href="\/campaigns\/new"[^>]*>(.*?)<\/a>/gs)].map((link) =>
		(link[1] ?? '').replace(/<[^>]*>/g, '').trim()
	);
}

describe('the "Start a campaign" link in the frame', () => {
	it.each(LANGS)(
		'is drawn for a signed-in person, in the Campaigns panel and in the menu (%s)',
		(lang) => {
			const links = startLinks(frame(lang, 'donor@example.test'));

			// Once in the desktop panel, once in the phone menu, in the visitor's language.
			expect(links).toEqual([t(lang, 'start_campaign'), t(lang, 'start_campaign')]);
		}
	);

	it.each(LANGS)('is not drawn for a signed-out visitor (%s)', (lang) => {
		const body = frame(lang, null);

		expect(startLinks(body)).toEqual([]);
		expect(body).not.toContain('/campaigns/new');
		expect(body).not.toContain(t(lang, 'start_campaign'));
		expect(body).not.toMatch(/class="top[^"]*signed-in/);
	});
});

describe('the header categories, as on tejido.org', () => {
	it.each(LANGS)("names its three categories in the visitor's language (%s)", (lang) => {
		const body = frame(lang, null);
		const buttons = [...body.matchAll(/<button class="nt"[^>]*data-mm="([a-z]+)"[^>]*>([^<]*)</g)];

		expect(buttons.map((button) => button[1])).toEqual(['campaigns', 'how', 'tejido']);
		expect(buttons.map((button) => button[2])).toEqual([
			t(lang, 'nav_cat_campaigns'),
			t(lang, 'x_about_nav'),
			t(lang, 'nav_cat_tejido')
		]);
	});

	it('marks the category holding this page, and starts its panels closed', () => {
		const body = frame('en', null);

		// This test's page is About, which is under "How it works".
		expect(body).toMatch(/<li class="on[^"]*"><button class="nt"[^>]*data-mm="how"/);
		expect(body.match(/<div class="mm[^"]*"[^>]*hidden/g)).toHaveLength(3);
		expect(body).toMatch(/<a href="\/about" aria-current="page">How Tejido works</);
		// The menu's accordion for this page's category starts open.
		expect(body).toMatch(/<details class="mc" open[^>]*><summary>How it works/);
	});
});
