<!--
	The header's categories in the phone and tablet menu: the same list as the desktop's top bar
	(nav.ts), as accordions, as on tejido.org. The category holding this page starts open.
-->
<script lang="ts">
	import { t, type Lang } from './i18n/index.ts';
	import { NAV_CATEGORIES, type NavCategory, type NavLink } from './nav.ts';

	let {
		lang,
		path,
		current,
		signedIn
	}: {
		lang: Lang;
		path: string;
		current: NavCategory['id'] | null;
		signedIn: boolean;
	} = $props();

	const isHere = (link: NavLink) => !link.external && link.href === path;
</script>

{#snippet arrow()}
	<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"
		><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" /></svg
	>
{/snippet}
{#snippet label(link: NavLink)}
	{t(lang, link.key)}{#if link.external}<span class="tn-out" aria-hidden="true">↗</span><span
			class="tn-sr">{t(lang, 'nav_opens_org')}</span
		>{/if}
{/snippet}

<div class="mnav-groups">
	{#each NAV_CATEGORIES as category (category.id)}
		<details class="mc" open={current === category.id}>
			<summary
				>{t(lang, category.key)}<svg class="cv" viewBox="0 0 10 6" aria-hidden="true"
					><path d="M1 1l4 4 4-4" /></svg
				></summary
			>
			<div class="mcl">
				<a class="mt" href={category.title.href}
					><span>{t(lang, category.blurb)}</span>{@render arrow()}</a
				>
				{#each category.groups as group (group.label)}
					<p class="gl">{t(lang, group.label)}</p>
					{#each group.links as link (link.href + link.key)}
						<a href={link.href} aria-current={isHere(link) ? 'page' : undefined}
							>{@render label(link)}</a
						>
					{/each}
				{/each}
				{#if category.side && (!category.side.signedIn || signedIn)}
					<p class="gl">{t(lang, category.side.label)}</p>
					{#each category.side.links as link (link.href)}
						<a href={link.href}>{@render label(link)}</a>
					{/each}
				{/if}
			</div>
		</details>
	{/each}
</div>
