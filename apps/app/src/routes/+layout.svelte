<script lang="ts">
	// The design system: the fonts, the tokens, the component stylesheet, then the App's look
	// (packages/ui/src/field-app.css: tejido.org's look on the light surface).
	import '@tejido/ui/styles.css';
	// Temporary: keeps pages not yet rebuilt on the design system looking right, and keeps the old
	// variable names (--bg, --ink, --muted, --line, --a, --b, --c, --warn) as aliases of the new tokens.
	import '@tejido/ui/legacy.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { FieldHeader } from '@tejido/ui';
	import { BRAND_NAME, LOGO } from '#lib/brand.ts';
	import { installHaptics } from '#lib/haptics.ts';
	import { installSky } from '#lib/sky.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// The look only: where the background turns from navy to sky (lib/sky.ts), and a short
	// vibration when a button is pressed, where the phone allows it (lib/haptics.ts).
	let screen = $state<HTMLElement>();
	onMount(() => {
		const stopSky = screen ? installSky(screen) : () => {};
		const stopHaptics = installHaptics();
		return () => {
			stopSky();
			stopHaptics();
		};
	});

	// Only pages this person can use. Someone who is not on a campaign has nothing to file.
	const links = $derived.by(() => {
		const party = data.nav?.party;
		if (!party) return [];
		// "Fix reports" is always here; the count shows only when there is something to fix.
		return [
			{ href: '/', label: 'Home' },
			{ href: '/chat', label: 'File a report' },
			{ href: '/upload', label: 'Upload' },
			{
				href: '/fix',
				label:
					party.incompleteReports > 0 ? `Fix reports (${party.incompleteReports})` : 'Fix reports'
			}
		];
	});
</script>

<!-- The icons. The fonts are self-hosted (packages/ui/src/fonts.css): no font service is called.
     The theme colour is the header's navy. -->
<svelte:head>
	<link rel="icon" href="/tejido-favicon.svg" type="image/svg+xml" />
	<link rel="icon" href="/tejido-app-icon-192.png" type="image/png" sizes="192x192" />
	<link rel="apple-touch-icon" href="/tejido-app-icon-180.png" />
	<meta name="theme-color" content="#0b1633" />
</svelte:head>

<!-- The root is a size container so components can respond to it as they do in the previews. -->
<div class="tj-screen" bind:this={screen}>
	<FieldHeader
		title={BRAND_NAME}
		logo={LOGO}
		subtitle={data.nav ? (data.nav.party?.name ?? data.nav.email) : undefined}
		subtitleTitle={data.nav?.email}
		{links}
		current={page.url.pathname}
	>
		{#snippet end()}
			{#if data.nav}
				<form method="POST" action="/auth/sign-out">
					<button type="submit" class="tj-btn tj-btn--quiet tj-btn--field">Sign out</button>
				</form>
			{:else}
				<a class="tj-btn tj-btn--secondary tj-btn--field" href="/auth/sign-in">Sign in</a>
			{/if}
		{/snippet}
	</FieldHeader>

	{#if data.nav && 'demo' in data.nav && data.nav.demo}
		<p class="app-demo" role="note">Demo campaign · not a real project</p>
	{/if}

	<!-- The one <main>. A page built on the design system starts with <div class="tj-fieldpage">. -->
	<main>
		{@render children()}
	</main>
</div>

<style>
	/* One line: "Demo campaign · not a real project". */
	.app-demo {
		margin: 0;
		padding: 6px 16px;
		background: rgba(11, 22, 51, 0.9);
		color: rgba(238, 243, 255, 0.8);
		font-size: 12px;
		line-height: 16px;
		text-align: center;
	}
	/* Temporary, for pages not yet rebuilt. Things a thumb has to hit are at least 44px tall. */
	:global(button, a.button) {
		min-height: 2.75rem;
		box-sizing: border-box;
	}
	:global(summary) {
		padding-block: 0.65rem;
	}
	:global(input[type='file']) {
		min-height: 2.75rem;
	}
	:global(input[type='file']::file-selector-button) {
		font: inherit;
		min-height: 2.75rem;
		padding: 0 0.9rem;
		margin-right: 0.75rem;
		color: var(--text-primary);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		cursor: pointer;
	}
</style>
