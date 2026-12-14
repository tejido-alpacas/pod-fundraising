/**
 * The Campaign Site's header, for the specs that check what a signed-in visitor and a
 * signed-out one see in it: its words in the four languages, its menu, its categories, and the
 * two places the "Start a campaign" link is: the Campaigns panel on a desktop, the Campaigns
 * accordion in the menu on a phone.
 *
 * The words are written out here, not read from the site's code, so a header that shows the
 * wrong language fails.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import type { E2eConfig } from './config.ts';

export type Lang = 'es' | 'en' | 'fr' | 'pt';
export const LANGS: Lang[] = ['es', 'en', 'fr', 'pt'];

export const HEADER_WORDS: Record<
	Lang,
	{
		menu: string;
		campaigns: string;
		signIn: string;
		signOut: string;
		start: string;
		signedInAs: string;
	}
> = {
	es: {
		menu: 'Menú',
		campaigns: 'Campañas',
		signIn: 'Iniciar sesión',
		signOut: 'Cerrar sesión',
		start: 'Inicia una campaña',
		signedInAs: 'Sesión iniciada: '
	},
	en: {
		menu: 'Menu',
		campaigns: 'Campaigns',
		signIn: 'Sign in',
		signOut: 'Sign out',
		start: 'Start a campaign',
		signedInAs: 'Signed in: '
	},
	fr: {
		menu: 'Menu',
		campaigns: 'Campagnes',
		signIn: 'Se connecter',
		signOut: 'Se déconnecter',
		start: 'Lancez une campagne',
		signedInAs: 'Connexion : '
	},
	pt: {
		menu: 'Menu',
		campaigns: 'Campanhas',
		signIn: 'Entrar',
		signOut: 'Sair',
		start: 'Comece uma campanha',
		signedInAs: 'Sessão iniciada: '
	}
};

/** The campaign builder: where "Start a campaign" leads. */
export const BUILDER_PATH = '/campaigns/new';

/** Opens `path` in `lang`, the way the language buttons do: the choice is kept in a cookie. */
export async function openIn(page: Page, cfg: E2eConfig, lang: Lang, path: string): Promise<void> {
	await page.goto(`${cfg.siteUrl}/lang?to=${lang}&back=${encodeURIComponent(path)}`);
	await expect(page.locator('html')).toHaveAttribute('lang', lang);
}

/** The header's menu button. It is on the screen only where the header has a menu. */
export function menuButton(page: Page, lang: Lang): Locator {
	return page.getByRole('button', { name: HEADER_WORDS[lang].menu, exact: true });
}

/** The header's menu, open or not. */
export function menu(page: Page): Locator {
	return page.locator('#mnav');
}

/** Opens the header's menu. The button only works once the page's script runs, so it retries. */
export async function openMenu(page: Page, lang: Lang): Promise<void> {
	const button = menuButton(page, lang);
	await expect(async () => {
		if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
		await expect(menu(page)).toBeVisible({ timeout: 1500 });
	}).toPass({ timeout: 30_000 });
}

/** Every link to the builder anywhere in the header, its menu included, shown or not. */
export function startLinks(page: Page): Locator {
	return page.getByRole('banner').locator(`a[href="${BUILDER_PATH}"]`);
}

/**
 * Opens one of the header's categories on a desktop, by its name: its panel drops down under
 * the bar. Retried for a moment: a button pressed before the page's script runs does nothing.
 */
export async function openCategory(page: Page, name: string | RegExp): Promise<void> {
	const button = page
		.getByRole('banner')
		.getByRole('button', { name, exact: typeof name === 'string' });
	await expect(async () => {
		if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
		await expect(button).toHaveAttribute('aria-expanded', 'true', { timeout: 1500 });
	}).toPass({ timeout: 30_000 });
}

/**
 * Opens one of the menu's accordions on a phone, by its name, unless it is open already. The
 * menu itself must be open.
 */
export async function openAccordion(page: Page, name: string | RegExp): Promise<void> {
	const accordion = menu(page)
		.locator('details')
		.filter({ has: page.locator('summary').filter({ hasText: name }) });
	if ((await accordion.getAttribute('open')) === null) {
		await accordion.locator('summary').click();
	}
	await expect(accordion).toHaveAttribute('open', '');
}

/** The "Start a campaign" link in the Campaigns panel, on a desktop. */
export function startInPanel(page: Page): Locator {
	return page.locator(`#mm-campaigns a[href="${BUILDER_PATH}"]`);
}

/** The "Start a campaign" link inside the header's menu, on a phone. */
export function startInMenu(page: Page): Locator {
	return menu(page).locator(`a[href="${BUILDER_PATH}"]`);
}
