<!--
	The header's categories on a desktop, each opening a panel under the bar, as on tejido.org
	(handoff v7, components/navigation). A panel opens on hover with a mouse, or on a click or
	tap; it closes 170ms after the pointer leaves, on Escape, on a click outside, when focus
	leaves it, and when a page opens. Arrow-down on a category moves into its panel. Only one
	panel is open at a time. Phones and tablets get the same list as accordions (MenuNav).
-->
<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { t, type Lang } from './i18n/index.ts';
	import { NAV_CATEGORIES, type NavCategory, type NavLink } from './nav.ts';

	let {
		lang,
		path,
		current,
		signedIn
	}: {
		lang: Lang;
		/** The page's path, to mark its link. */
		path: string;
		/** The category holding this page, or null. */
		current: NavCategory['id'] | null;
		signedIn: boolean;
	} = $props();

	let open = $state<NavCategory['id'] | null>(null);
	/** The open panel, drawn in: set a frame after it is shown, so it fades and slides in. */
	let shown = $state<NavCategory['id'] | null>(null);
	let nav: HTMLElement | undefined = $state();
	let timer: ReturnType<typeof setTimeout> | undefined;
	let fineHover = false;
	/** When the open panel was opened, so a click right after the hover that opened it keeps it. */
	let openedAt = 0;

	function show(id: NavCategory['id']) {
		clearTimeout(timer);
		if (open === id) return;
		open = id;
		openedAt = performance.now();
		shown = null;
		requestAnimationFrame(() => {
			if (open === id) shown = id;
		});
	}
	function hide(now: boolean) {
		clearTimeout(timer);
		const close = () => {
			open = null;
			shown = null;
		};
		if (now) close();
		else timer = setTimeout(close, 170);
	}

	onMount(() => {
		const query = matchMedia('(hover: hover) and (pointer: fine)');
		fineHover = query.matches;
		const change = () => (fineHover = query.matches);
		query.addEventListener('change', change);
		const resize = () => {
			if (open && innerWidth <= 1000) hide(true);
		};
		addEventListener('resize', resize);
		return () => {
			clearTimeout(timer);
			query.removeEventListener('change', change);
			removeEventListener('resize', resize);
		};
	});

	afterNavigate(() => hide(true));

	function onKey(event: KeyboardEvent, id: NavCategory['id']) {
		if (event.key !== 'ArrowDown') return;
		event.preventDefault();
		show(id);
		// The panel is drawn on the next frame; then its first link takes the focus.
		requestAnimationFrame(() => nav?.querySelector<HTMLElement>(`#mm-${id} a`)?.focus());
	}
	function onWindowKey(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !open) return;
		const id = open;
		hide(true);
		nav?.querySelector<HTMLElement>(`[data-mm="${id}"]`)?.focus();
	}
	function onWindowPointer(event: PointerEvent) {
		if (open && nav && !nav.contains(event.target as Node)) hide(true);
	}
	function onFocusOut(event: FocusEvent) {
		if (open && nav && !nav.contains(event.relatedTarget as Node | null)) hide(true);
	}

	const isHere = (link: NavLink) => !link.external && link.href === path;
	const visible = (category: NavCategory) => category.side && (!category.side.signedIn || signedIn);
</script>

<svelte:window onkeydown={onWindowKey} onpointerdown={onWindowPointer} />

{#snippet arrow()}
	<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"
		><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" /></svg
	>
{/snippet}
{#snippet outside()}
	<span class="tn-out" aria-hidden="true">↗</span><span class="tn-sr"
		>{t(lang, 'nav_opens_org')}</span
	>
{/snippet}

<nav
	class="tn"
	aria-label={t(lang, 'x_tabs_label')}
	bind:this={nav}
	onpointerleave={() => {
		if (fineHover && open) hide(false);
	}}
	onpointerenter={() => clearTimeout(timer)}
	onfocusout={onFocusOut}
>
	<ul>
		{#each NAV_CATEGORIES as category (category.id)}
			<li class:on={current === category.id}>
				<button
					class="nt"
					type="button"
					data-mm={category.id}
					aria-expanded={open === category.id}
					aria-controls="mm-{category.id}"
					onclick={() => {
						if (open !== category.id) show(category.id);
						else if (performance.now() - openedAt > 400) hide(true);
					}}
					onpointerenter={() => {
						if (fineHover) show(category.id);
					}}
					onkeydown={(event) => onKey(event, category.id)}
					>{t(lang, category.key)}<svg class="cv" viewBox="0 0 10 6" aria-hidden="true"
						><path d="M1 1l4 4 4-4" /></svg
					></button
				>
			</li>
		{/each}
	</ul>
	<div class="mms">
		{#each NAV_CATEGORIES as category (category.id)}
			<div
				class="mm"
				class:in={shown === category.id}
				id="mm-{category.id}"
				hidden={open !== category.id}
			>
				<div class="mi">
					<a class="mt" href={category.title.href}
						>{t(lang, category.title.key)}{@render arrow()}{#if category.title.external}<span
								class="tn-sr">{t(lang, 'nav_opens_org')}</span
							>{/if}</a
					>
					<p>{t(lang, category.blurb)}</p>
				</div>
				{#each category.groups as group (group.label)}
					<div class="mx">
						<p class="gl">{t(lang, group.label)}</p>
						<ul>
							{#each group.links as link (link.href + link.key)}
								<li>
									<a href={link.href} aria-current={isHere(link) ? 'page' : undefined}
										>{t(lang, link.key)}{#if link.external}{@render outside()}{/if}</a
									>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
				{#if category.side && visible(category)}
					<div class="mx sidecol">
						<p class="gl">{t(lang, category.side.label)}</p>
						<p class="sdesc">{t(lang, category.side.text)}</p>
						{#each category.side.links as link (link.href)}
							<a class="nb" href={link.href}
								><span
									>{t(lang, link.key)}{#if link.external}<span class="tn-sr"
											>{t(lang, 'nav_opens_org')}</span
										>{/if}</span
								>{@render arrow()}</a
							>
						{/each}
					</div>
				{/if}
			</div>
		{/each}
	</div>
</nav>
