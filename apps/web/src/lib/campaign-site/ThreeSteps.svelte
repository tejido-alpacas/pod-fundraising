<!--
	The home page's three steps, woven as on tejido.org (its home page's "woven steps"): a
	marigold thread draws down the page as you scroll and lights each knot as it reaches it.
	The thread, the knots and the numbers are tejido.org's; the words say what tejido.net does.
	With reduced motion the thread is drawn and every step shown at once.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { t, type Lang, type StringKey } from './i18n/index.ts';

	let { lang }: { lang: Lang } = $props();

	const STEPS: { title: StringKey; text: StringKey; at: number; side: 'left' | 'right' }[] = [
		{ title: 'step1_t', text: 'step1_d', at: 0.2, side: 'left' },
		{ title: 'step2_t', text: 'step2_d', at: 0.5, side: 'right' },
		{ title: 'step3_t', text: 'step3_d', at: 0.8, side: 'left' }
	];

	let weave: HTMLDivElement | undefined = $state();
	/** How far the thread is drawn, 0 to 1. Before the page runs its script, all of it. */
	let progress = $state(1);

	onMount(() => {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduce || !weave) return;
		const box = weave;
		let frame = 0;
		// tejido.org's numbers: the thread reaches a point when it is 62% of the way down the screen.
		const measure = () => {
			frame = 0;
			const rect = box.getBoundingClientRect();
			progress = Math.min(1, Math.max(0, (innerHeight * 0.62 - rect.top) / rect.height));
		};
		const schedule = () => {
			if (frame === 0) frame = requestAnimationFrame(measure);
		};
		measure();
		addEventListener('scroll', schedule, { passive: true });
		addEventListener('resize', schedule);
		return () => {
			removeEventListener('scroll', schedule);
			removeEventListener('resize', schedule);
			if (frame !== 0) cancelAnimationFrame(frame);
		};
	});
</script>

<section class="tj-steps" id="steps" aria-labelledby="steps-title">
	<div class="wrap">
		<h2 id="steps-title">{t(lang, 'steps_title')}</h2>
		<div
			class="weave"
			class:done={progress >= 0.995}
			bind:this={weave}
			style:--wp={progress.toFixed(4)}
		>
			<svg class="wv" viewBox="0 0 1000 1500" preserveAspectRatio="none" aria-hidden="true">
				<path
					class="warp"
					d="M500 0 C500 110 820 150 820 300 C820 480 180 520 180 750 C180 980 820 1020 820 1200 C820 1350 500 1390 500 1500"
					vector-effect="non-scaling-stroke"
				/>
				<path
					class="weft"
					d="M500 0 C500 110 180 150 180 300 C180 480 820 520 820 750 C820 980 180 1020 180 1200 C180 1350 500 1390 500 1500"
					pathLength="1"
					vector-effect="non-scaling-stroke"
				/>
			</svg>
			<ol>
				{#each STEPS as step, index (step.title)}
					<li class="kn k{index + 1} {step.side}" class:on={progress >= step.at}>
						<i aria-hidden="true"></i>
						<div class="kt">
							<span class="n" aria-hidden="true">{index + 1}</span>
							<h3>{t(lang, step.title)}</h3>
							<p>{t(lang, step.text)}</p>
						</div>
					</li>
				{/each}
			</ol>
			<span class="wend" aria-hidden="true"></span>
		</div>
	</div>
</section>

<style>
	/* tejido.org's rules for the woven steps (css/home.css, .weave), with its numbers. */
	.tj-steps {
		padding: clamp(72px, 12vh, 140px) 0 clamp(56px, 10vh, 120px);
	}
	h2 {
		font: 400 clamp(36px, 4.6vw, 60px) / 1.08 var(--serif);
		letter-spacing: -0.02em;
		text-align: center;
		margin: 0 auto;
		max-width: 22ch;
	}
	.weave {
		position: relative;
		height: clamp(900px, 130vh, 1300px);
		margin-top: clamp(40px, 7vh, 88px);
	}
	.wv {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.wv path {
		fill: none;
	}
	.warp {
		stroke: rgba(122, 150, 214, 0.28);
		stroke-width: 1.5;
	}
	.weft {
		stroke: #e39a2a;
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-dasharray: 1;
		stroke-dashoffset: calc(1 - var(--wp, 1));
		filter: drop-shadow(0 0 6px rgba(227, 154, 42, 0.45));
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.kn {
		position: absolute;
		width: 0;
		height: 0;
		z-index: 2;
	}
	.k1 {
		left: 18%;
		top: 20%;
	}
	.k2 {
		left: 82%;
		top: 50%;
	}
	.k3 {
		left: 18%;
		top: 80%;
	}
	.kn > i {
		position: absolute;
		z-index: 2;
		left: -13px;
		top: -13px;
		width: 26px;
		height: 26px;
		border-radius: 50%;
		background: #0b1633;
		box-shadow: inset 0 0 0 2px rgba(122, 150, 214, 0.4);
		transition: all 0.7s cubic-bezier(0.3, 1.6, 0.5, 1);
	}
	.kn.on > i {
		background: #e39a2a;
		box-shadow:
			0 0 0 7px rgba(227, 154, 42, 0.16),
			0 0 26px rgba(227, 154, 42, 0.6);
		transform: scale(1.08);
	}
	.kt {
		position: absolute;
		z-index: 1;
		top: -56px;
		width: min(34vw, 420px);
		padding: 22px 26px 24px;
		border-radius: 4px;
		background: rgba(11, 22, 51, 0.86);
		-webkit-backdrop-filter: blur(10px);
		backdrop-filter: blur(10px);
		box-shadow:
			0 0 0 1px rgba(157, 176, 214, 0.12),
			0 20px 50px -20px rgba(0, 0, 0, 0.6);
		opacity: 0;
		transform: translateY(24px);
		transition:
			opacity 1s cubic-bezier(0.2, 0.7, 0.2, 1) 0.15s,
			transform 1s cubic-bezier(0.2, 0.7, 0.2, 1) 0.15s;
	}
	.left .kt {
		left: 34px;
	}
	.right .kt {
		right: 34px;
		text-align: right;
	}
	.kn.on .kt {
		opacity: 1;
		transform: none;
	}
	.n {
		display: block;
		font: italic 400 clamp(48px, 5vw, 72px) / 1 var(--serif);
		color: #e39a2a;
		margin-bottom: 10px;
	}
	h3 {
		font: 400 clamp(28px, 3vw, 40px) / 1.15 var(--serif);
		margin: 0 0 10px;
	}
	.kt p {
		margin: 0;
		color: #c8d6f2;
		font-size: clamp(16px, 1.2vw, 19px);
		line-height: 1.6;
	}
	.wend {
		position: absolute;
		left: 50%;
		bottom: -8px;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		border-radius: 50%;
		background: #e39a2a;
		opacity: 0;
		transform: scale(0.3);
		transition: all 0.6s cubic-bezier(0.3, 1.6, 0.5, 1);
	}
	.weave.done .wend {
		opacity: 1;
		transform: none;
		box-shadow: 0 0 18px rgba(227, 154, 42, 0.7);
	}
	@media (max-width: 860px) {
		.weave {
			height: 1200px;
		}
		.k1,
		.k3 {
			left: 14%;
		}
		.k2 {
			left: 86%;
		}
		.kt {
			width: 68vw;
			top: -28px;
		}
		.left .kt {
			left: 30px;
		}
		.right .kt {
			right: 30px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.weft {
			stroke-dashoffset: 0;
		}
		.kt,
		.kn > i,
		.wend {
			transition: none;
		}
	}
</style>
