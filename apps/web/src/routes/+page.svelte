<!--
	The home page, as in the tejido.org rebrand (mockups/png/Main.png): a photo hero, the newest
	campaigns from our database, and the three steps woven as on tejido.org.
	Hero photo: the Venezuelan coast from the air, from tejido.org's photo set (Unsplash).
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
</script>

<PageMeta title="tejido · {t(lang, 'tagline')}" description={t(lang, 'x_home_lead')} />

<div class="hero x-hero x-hero-photo">
	<img
		class="x-hero-bg"
		src="/tejido-org/media/coast-venezuela.jpg"
		alt=""
		width="1080"
		height="1814"
		fetchpriority="high"
	/>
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
