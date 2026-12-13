<!--
	The milestone thread on the home page: every milestone of the campaign as a knot on one
	thread, in order, as tejido.org's woven thread in miniature. Confirmed knots are filled
	marigold and the thread is drawn marigold up to the last of them; a knot waiting for
	confirmation is a pale ring; this person's next milestone is a larger ring that pulses slowly,
	peach when it is overdue; the rest are small light rings. The count is also written out, and the whole thread has a label
	that says the same in words. Track B owns this file.
-->
<script lang="ts">
	import type { Knot } from './home.ts';

	let { knots }: { knots: readonly Knot[] } = $props();

	const WIDTH = 346;
	const EDGE = 12;
	const MID = 12;

	const xs = $derived(
		knots.map((_, index) =>
			knots.length === 1 ? WIDTH / 2 : EDGE + (index * (WIDTH - 2 * EDGE)) / (knots.length - 1)
		)
	);
	/** A gentle wave through the knots up to `last` (an index), or null with nothing to draw. */
	function wave(last: number): string | null {
		const points = xs.slice(0, last + 1);
		if (points.length < 2) return null;
		let previous = 0;
		return points
			.map((x, index) => {
				const step =
					index === 0
						? `M ${x} ${MID}`
						: `Q ${(previous + x) / 2} ${index % 2 === 1 ? 3 : 21} ${x} ${MID}`;
				previous = x;
				return step;
			})
			.join(' ');
	}

	const confirmed = $derived(knots.filter((knot) => knot.status === 'confirmed').length);
	const waiting = $derived(knots.filter((knot) => knot.status === 'claimed').length);
	const next = $derived(knots.find((knot) => knot.next));
	const lastConfirmed = $derived(knots.findLastIndex((knot) => knot.status === 'confirmed'));
	const label = $derived(
		[
			`Milestones: ${confirmed} of ${knots.length} confirmed`,
			waiting > 0 && `${waiting} waiting for confirmation`,
			next &&
				`your next one, milestone ${next.position}, ${next.overdue ? 'is overdue' : 'is open'}`
		]
			.filter(Boolean)
			.join(', ')
	);
	function kind(knot: Knot): string {
		if (knot.next) return knot.overdue ? 'is-next is-overdue' : 'is-next';
		if (knot.status === 'confirmed') return 'is-confirmed';
		if (knot.status === 'claimed') return 'is-claimed';
		return 'is-open';
	}
</script>

{#if knots.length > 0}
	<div class="app-thread">
		<p class="app-thread__head">
			<span class="app-thread__label">Milestones</span>
			<span>{confirmed} of {knots.length} confirmed</span>
		</p>
		<svg viewBox="0 0 {WIDTH} 24" role="img" aria-label={label}>
			{#if wave(knots.length - 1)}
				<path class="app-thread__base" pathLength="1" d={wave(knots.length - 1)} />
			{/if}
			{#if wave(lastConfirmed)}
				<path class="app-thread__done" pathLength="1" d={wave(lastConfirmed)} />
			{/if}
			{#each knots as knot, index (knot.position)}
				<circle
					class={['app-thread__knot', kind(knot)]}
					style:animation-delay="{0.5 + index * 0.25}s"
					cx={xs[index]}
					cy={MID}
					r={knot.next ? 7 : knot.status === 'confirmed' || knot.status === 'claimed' ? 6 : 5}
				/>
			{/each}
		</svg>
	</div>
{/if}

<style>
	.app-thread {
		display: grid;
		gap: var(--space-2);
	}
	.app-thread__head {
		display: flex;
		justify-content: space-between;
		margin: 0;
		font-size: 13px;
		line-height: 18px;
		color: var(--status-progress-ring, var(--text-secondary));
	}
	.app-thread__label {
		color: var(--label);
		font-weight: 500;
	}
	svg {
		display: block;
		width: 100%;
		height: 24px;
		overflow: visible;
	}
	path {
		fill: none;
	}
	.app-thread__base {
		stroke: var(--thread-line);
		stroke-width: 2;
	}
	.app-thread__done {
		stroke: var(--thread-done);
		stroke-width: 2;
	}
	.app-thread__knot {
		transform-box: fill-box;
		transform-origin: center;
		stroke-width: 1.5;
	}
	.is-confirmed {
		fill: var(--thread-done);
	}
	.is-claimed {
		fill: var(--thread-claimed);
		stroke: var(--status-progress-ring, var(--thread-knot-line));
	}
	.is-open {
		fill: var(--thread-knot);
		stroke: var(--thread-knot-line);
	}
	.is-next {
		fill: var(--thread-next);
		stroke: var(--status-progress-ring, var(--label));
		stroke-width: 2;
	}
	.is-next.is-overdue {
		stroke: var(--status-overdue-dot, var(--status-attention-icon));
	}
	@media (prefers-reduced-motion: no-preference) {
		.app-thread__base,
		.app-thread__done {
			stroke-dasharray: 1;
			animation: app-draw 2.4s cubic-bezier(0.4, 0, 0.2, 1) 0.4s both;
		}
		.app-thread__knot:not(.is-next) {
			animation: app-knot 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.4) both;
		}
		.is-next {
			animation: app-beat 2.4s ease-in-out infinite !important;
		}
	}
	@keyframes app-draw {
		from {
			stroke-dashoffset: 1;
		}
		to {
			stroke-dashoffset: 0;
		}
	}
	@keyframes app-knot {
		from {
			opacity: 0;
			transform: scale(0.3);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}
	@keyframes app-beat {
		0%,
		100% {
			opacity: 1;
			transform: scale(1);
		}
		50% {
			opacity: 0.5;
			transform: scale(1.35);
		}
	}
</style>
