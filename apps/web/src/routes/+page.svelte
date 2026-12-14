<!--
	The home page, as in the tejido.org rebrand (mockups/png/Main.png): a film hero, the newest
	campaigns from our database, and the three steps woven as on tejido.org.
	Hero film: a 34-second aerial loop of Venezuela cut from "Venezuela in 4K" by Adnan of 4k Films
	by Adnan, used with his permission (the owner, 14 December 2026), as on tejido.org (handoff v7).
	Phones get the 1280px file, wider screens the 1920px one. People who ask for reduced motion see
	the still poster instead.
-->
<script lang="ts">
	import PageMeta from '#lib/campaign-site/PageMeta.svelte';
	import CampaignCard from '#lib/campaign-site/CampaignCard.svelte';
	import ThreeSteps from '#lib/campaign-site/ThreeSteps.svelte';
	import Icon from '#lib/campaign-site/Icon.svelte';
	import { t } from '#lib/campaign-site/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const lang = $derived(data.lang);
	/** The home page shows the three newest; Explore shows them all. */
	const newest = $derived(data.campaigns.slice(0, 3));

	const FILM_URL = 'https://www.youtube.com/watch?v=xEtc8o6RGjY';
	let film: HTMLVideoElement | undefined = $state();
	/**
	 * The film starts here rather than with autoplay, so that people who ask for reduced motion
	 * never download it: for them it stays hidden (CSS) and only the poster shows.
	 */
	$effect(() => {
		if (!film) return;
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
		const apply = () => {
			if (!film) return;
			if (reduce.matches) film.pause();
			else void film.play().catch(() => {});
		};
		apply();
		reduce.addEventListener('change', apply);
		return () => reduce.removeEventListener('change', apply);
	});
</script>

<PageMeta title="tejido · {t(lang, 'tagline')}" description={t(lang, 'x_home_lead')} />

<div class="hero x-hero x-hero-photo">
	<img
		class="x-hero-bg"
		src="/media/hero-poster.jpg"
		alt=""
		width="1920"
		height="912"
		fetchpriority="high"
	/>
	<video
		bind:this={film}
		class="x-hero-bg x-hero-film"
		poster="/media/hero-poster.jpg"
		preload="none"
		muted
		loop
		playsinline
		aria-label={t(lang, 'hero_film_label')}
	>
		<source src="/media/hero-1280.mp4" type="video/mp4" media="(max-width: 760px)" />
		<source src="/media/hero-1920.mp4" type="video/mp4" />
	</video>
	<a class="x-film-credit" href={FILM_URL} target="_blank" rel="noopener"
		><span>{t(lang, 'hero_film_credit')}</span><svg viewBox="0 0 12 12" aria-hidden="true"
			><path d="M4 2h6v6M10 2 3 9" /></svg
		></a
	>
	<div class="wrap">
		<p class="x-tagline">
			La red que nos une.{#if lang !== 'es'}
				<span>{t(lang, 'tagline')}</span>{/if}
		</p>
		<h1>{t(lang, 'x_home_h1')}</h1>
		<p class="x-hero-lead">{t(lang, 'x_home_lead')}</p>
		<div class="x-hero-actions">
			<a class="btn btn-orange x-btn-lg" href="/needs"
				><Icon name="heart" /><span>{t(lang, 'x_give_now')}</span></a
			>
			<a class="btn btn-ghost-w x-btn-lg" href="/campaigns/new"
				><Icon name="bolt" /><span>{t(lang, 'tile_start')}</span></a
			>
		</div>
	</div>
</div>

<section class="x-sec" id="campaigns">
	<div class="wrap">
		<div class="x-row">
			<h2 class="x-h2">{t(lang, 'x_explore_title')}</h2>
			{#if data.campaigns.length > newest.length}
				<a class="x-more" href="/explore">{t(lang, 'x_explore_all')} &rarr;</a>
			{/if}
		</div>
		{#if newest.length === 0}
			<div class="card x-empty x-empty-in">
				<span class="x-empty-ic"><Icon name="info" size={28} /></span>
				<h2>{t(lang, 'campaigns_none')}</h2>
			</div>
		{:else}
			<div class="x-grid">
				{#each newest as campaign (campaign.id)}
					<CampaignCard {campaign} {lang} />
				{/each}
			</div>
		{/if}
	</div>
</section>

<ThreeSteps {lang} />

<style>
	/*
		The photo hero: the picture fills the hero and fades into the navy below, as on tejido.org.
		The picture and its shade both fade out at the bottom (a mask), so the page's own lit navy
		shows through and there is no line where the hero ends.
	*/
	.x-hero-photo {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		min-height: min(86vh, 760px);
		display: flex;
		align-items: center;
	}
	.x-hero-photo::after {
		content: '';
		display: block; /* the site hides .hero::after; this one is the photo's shade */
		position: absolute;
		inset: 0;
		height: auto;
		z-index: -1;
		background:
			linear-gradient(
				90deg,
				rgba(11, 22, 51, 0.88) 0%,
				rgba(11, 22, 51, 0.55) 55%,
				rgba(11, 22, 51, 0.3) 100%
			),
			linear-gradient(180deg, rgba(11, 22, 51, 0.35) 0%, rgba(11, 22, 51, 0) 40%, #0b1633 100%);
	}
	.x-hero-photo::after {
		-webkit-mask-image: linear-gradient(180deg, #000 0%, #000 72%, transparent 100%);
		mask-image: linear-gradient(180deg, #000 0%, #000 72%, transparent 100%);
	}
	/* The picture starts fading earlier than its shade, so it never shows through brighter. */
	.x-hero-bg {
		-webkit-mask-image: linear-gradient(180deg, #000 0%, #000 50%, transparent 92%);
		mask-image: linear-gradient(180deg, #000 0%, #000 50%, transparent 92%);
	}
	.x-hero-bg {
		position: absolute;
		inset: 0;
		z-index: -2;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 40%;
	}
	.x-hero-photo .wrap {
		width: 100%;
	}
	/* The film sits over its own poster; with reduced motion only the poster shows. */
	.x-hero-film {
		z-index: -2;
	}
	@media (prefers-reduced-motion: reduce) {
		.x-hero-film {
			display: none;
		}
	}
	/* The credit, bottom right, as on tejido.org: small and quiet, marigold on hover. */
	.x-film-credit {
		position: absolute;
		right: 20px;
		bottom: 16px;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		font-size: 12px;
		color: rgba(255, 255, 255, 0.55);
		text-decoration: none;
	}
	.x-film-credit:hover,
	.x-film-credit:focus-visible {
		color: #f2c27a;
	}
	.x-film-credit svg {
		width: 9px;
		height: 9px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.4;
	}
	@media (max-width: 720px) {
		.x-hero-photo {
			min-height: 0;
		}
		.x-hero-photo::after {
			background: linear-gradient(
				180deg,
				rgba(11, 22, 51, 0.7) 0%,
				rgba(11, 22, 51, 0.82) 60%,
				#0b1633 100%
			);
		}
	}
</style>
