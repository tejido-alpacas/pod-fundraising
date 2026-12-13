<script lang="ts">
	import { onMount } from 'svelte';
	import { Banner, Button, Icon, StatusBadge, type IconName } from '@tejido/ui';
	import { shortDay } from '#lib/dates.ts';
	import { needsYou } from '#lib/due.ts';
	import FieldPage from '#lib/FieldPage.svelte';
	import { greetingFor } from '#lib/home.ts';
	import MilestoneThread from '#lib/MilestoneThread.svelte';
	import { cadencePhrase, ROLES, roleName } from '#lib/roles.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/**
	 * "Good morning", by the hour on the person's own phone. The server does not know their
	 * time of day, so until the page has loaded it says "Hello".
	 */
	let greeting = $state('Hello');
	onMount(() => {
		greeting = greetingFor(new Date().getHours());
	});

	const milestones = $derived(data.viewer === 'party' ? data.milestones : []);
	/** What this person has to do themselves, soonest first. */
	const toDo = $derived(milestones.filter((milestone) => needsYou(milestone.step)));
	const incomplete = $derived(data.viewer === 'party' ? data.incompleteReports : 0);
	const confirmer = $derived(data.viewer === 'party' && data.party.role === 'confirmer');

	/** The tasks, as large actions. Fixing appears only when there is something to fix. */
	const tasks = $derived.by(() => {
		const list: { href: string; icon: IconName; title: string; line: string; tone?: string }[] = [
			confirmer
				? {
						href: '/chat',
						icon: 'message',
						title: 'Confirm a milestone',
						line: 'A short conversation. You see what was reported, and nothing is filed until you say yes.'
					}
				: {
						href: '/chat',
						icon: 'message',
						title: 'File a report',
						line: 'A short conversation. You say what was done, and nothing is filed until you say yes.'
					},
			{
				href: '/upload',
				icon: 'camera',
				title: 'Add evidence',
				line: 'Take a photo or choose files to go with a report.'
			}
		];
		if (incomplete > 0) {
			list.push({
				href: '/fix',
				icon: 'receipt-missing',
				title:
					incomplete === 1 ? 'Fix 1 incomplete report' : `Fix ${incomplete} incomplete reports`,
				line: 'Something was missing when it arrived. Add it without paying again.',
				tone: 'attention'
			});
		}
		return list;
	});
</script>

<svelte:head><title>Tejido</title></svelte:head>

{#if data.viewer === 'signed_out'}
	<FieldPage title="Tejido" subtitle="Field app">
		<p class="text-eyebrow">Tejido field app</p>
		<h1>Report your work on a funded project</h1>
		<p class="tj-fieldpage__lede">
			Contractors, suppliers and confirmers use this app to report work, add photos and documents,
			and confirm milestones. Donors follow the project through what is filed here.
		</p>

		<div class="tj-card">
			<h2 class="app-cardtitle">Have an invitation?</h2>
			<p>
				Open the link in the invitation you were sent. It shows your project and your role, and
				signs you in to it. Use that link each time, so we know which project you are on.
			</p>
		</div>

		<p class="tj-plain">
			<Icon name="wallet" />
			<span>
				Signing in with Qatom from an invitation links two wallets to the project. No money moves
				when you sign in.
			</span>
		</p>

		{#snippet actions()}
			<Button variant="primary" size="field" block href="/auth/sign-in">Sign in with Qatom</Button>
			<p class="tj-help app-center">To file reports you also need an invitation to a project.</p>
		{/snippet}
	</FieldPage>
{:else if data.viewer === 'no_party'}
	<FieldPage title="Tejido" subtitle={data.email}>
		<p class="text-eyebrow">Signed in</p>
		<h1>You’re not on a project yet</h1>
		<p class="tj-fieldpage__lede app-wrap">
			You are signed in as {data.email}, but this sign-in is not connected to a project, so there is
			nothing for you to report on.
		</p>
		<Banner tone="neutral" icon="info" title="What to do">
			Open the link in the invitation you were sent and sign in from that page. That connects you to
			your project. If you have no invitation, ask the person running the project to send one to the
			email address you use with Qatom.
		</Banner>
	</FieldPage>
{:else}
	{@const { party, campaign } = data}
	<FieldPage
		title={campaign.title}
		subtitle="{party.name} · {roleName(party)}"
		tabs={{ current: '/', incompleteReports: incomplete }}
	>
		<div class="app-intro">
			<p class="text-eyebrow">{greeting}, {party.name}</p>
			<h1>{campaign.title}</h1>
			{#if data.confirmers.length > 0}
				<p class="app-intro__meta">
					Confirmed by
					{#each data.confirmers as confirmer, index (confirmer.name)}
						{index === 0 ? '' : index === data.confirmers.length - 1 ? ' and ' : ', '}<span
							class="app-intro__who">{confirmer.name}</span
						>{#if confirmer.title}<span class="app-dot" aria-hidden="true">·</span><span
								class="tj-vh"
								>,
							</span>{confirmer.title}{/if}
					{/each}
				</p>
			{/if}
		</div>
		<p class="tj-fieldpage__lede">
			{#if confirmer}
				{ROLES.confirmer.does}
			{:else}
				You log your work {cadencePhrase(campaign.cadence)} and report each milestone when it is done.
			{/if}
		</p>

		{#if data.photo}
			<figure class="app-photo">
				<img
					src={data.photo.url}
					alt={data.photo.caption ?? 'The latest photo filed on this project'}
					loading="lazy"
				/>
			</figure>
		{/if}

		<MilestoneThread knots={data.thread} />

		{#if !party.walletsLinked}
			<Banner
				tone="attention"
				icon="wallet"
				title="Finish linking your Qatom wallets"
				role="status"
			>
				Your wallets are not linked to this project yet, so you cannot file a report. Sign in once
				more to link them. No money moves when you sign in.
				{#snippet actions()}
					<Button size="field" href="/auth/sign-in?party={party.id}">Sign in with Qatom</Button>
				{/snippet}
			</Banner>
		{/if}

		<section class="tj-section" aria-labelledby="due">
			<h2 class="tj-section__title" id="due">Due next</h2>
			<div class="tj-card">
				{#each toDo as milestone (milestone.id)}
					<div class="tj-mscard__row" class:tj-tone--critical={milestone.overdueDays > 0}>
						<Icon name={milestone.overdueDays > 0 ? 'ms-overdue' : 'calendar'} size={18} />
						<div>
							<strong>Milestone {milestone.position}: {milestone.title}</strong>
							<span>
								{#if milestone.step === 'confirm'}
									Reported as done. It is waiting for you to confirm it.
								{:else if milestone.overdueDays > 0}
									<span class="app-overdue"
										>Was due {shortDay(milestone.dueDate)}<span class="app-dot" aria-hidden="true"
											>·</span
										><span class="tj-vh">, </span>{milestone.overdueDays === 1
											? '1 day overdue'
											: `${milestone.overdueDays} days overdue`}</span
									>
								{:else}
									Due {shortDay(milestone.dueDate)}. Report it when it is done.
								{/if}
							</span>
						</div>
					</div>
				{:else}
					<div class="tj-mscard__row">
						<Icon name="check" size={18} />
						<div>
							<strong>No milestone is waiting on you</strong>
							<span>
								{#if confirmer}
									You will have something to confirm once work is reported as done.
								{:else}
									Nothing of yours is ready to report as done right now.
								{/if}
							</span>
						</div>
					</div>
				{/each}
				{#if !confirmer}
					<div class="tj-mscard__row">
						<Icon name="clock" size={18} />
						<div>
							<strong>Work log, {cadencePhrase(campaign.cadence)}</strong>
							<span>A short note on what was done, with photos if you have them.</span>
						</div>
					</div>
				{/if}
			</div>
		</section>

		<section class="tj-section" aria-labelledby="tasks">
			<h2 class="tj-section__title" id="tasks">What you can do</h2>
			<ul class="app-tasks">
				{#each tasks as task, index (task.href)}
					<li>
						<a
							class={[
								'app-task',
								index === 0 && 'app-task--primary',
								task.tone && `is-${task.tone}`
							]}
							href={task.href}
						>
							<Icon name={task.icon} size={24} />
							<span class="app-task__text">
								<strong>{task.title}</strong>
								<span>{task.line}</span>
							</span>
							<Icon name="chevron-right" />
						</a>
					</li>
				{/each}
			</ul>
			<p class="app-footnote">
				<Icon name="eye" size={16} />
				<span>Every report you file is public, under your name.</span>
			</p>
		</section>

		{#if milestones.length > 0}
			<section class="tj-section" aria-labelledby="milestones">
				<div class="app-sectionhead">
					<h2 class="tj-section__title" id="milestones">Your milestones</h2>
					<p class="app-sectionhead__sub">
						{confirmer ? 'The ones you confirm' : 'The ones you report on'}
					</p>
				</div>
				<div class="tj-msrows">
					{#each milestones as milestone (milestone.id)}
						<div
							class={[
								'tj-msrow',
								`tj-tone--${milestone.overdueDays > 0 ? 'critical' : milestone.status === 'in-progress' ? 'progress' : milestone.status === 'confirmed' ? 'confirmed' : 'neutral'}`,
								milestone.status === 'confirmed' && 'tj-msrow--confirmed',
								milestone.status === 'claimed' && 'tj-msrow--claimed'
							]}
						>
							<span class="tj-msrow__n" aria-hidden="true">{milestone.position}</span>
							<div class="tj-msrow__main">
								<p class="tj-msrow__title">
									<span class="tj-vh">{`Milestone ${milestone.position}: `}</span>{milestone.title}
								</p>
								<p class="tj-msrow__meta">
									{#if milestone.step === 'done'}
										Confirmed. Nothing more to do.
									{:else if milestone.step === 'confirm'}
										Reported as done. Waiting for you to confirm.
									{:else if milestone.step === 'claim'}
										Due {shortDay(milestone.dueDate)}. Yours to report.
									{:else if milestone.part === 'owes'}
										You reported this as done. Confirmation is still pending.
									{:else}
										Due {shortDay(milestone.dueDate)}. You confirm it after it is reported.
									{/if}
								</p>
							</div>
							<div class="tj-msrow__status">
								{#if milestone.overdueDays > 0}
									<StatusBadge state="overdue" label="Overdue · {milestone.overdueDays}d" />
								{:else}
									<StatusBadge state={milestone.status} />
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</section>
		{/if}

		<!-- The account: who is signed in, and signing out. Kept out of the header, where the
		     least used action should not be the most prominent one. -->
		<div class="app-account">
			<p class="tj-help app-wrap">Signed in with the Qatom account {data.email}.</p>
			<form method="POST" action="/auth/sign-out">
				<button type="submit" class="tj-btn tj-btn--secondary app-signout">Sign out</button>
			</form>
		</div>
	</FieldPage>
{/if}

<style>
	/* A heading, so it takes the heading font (EB Garamond). */
	.app-cardtitle {
		font: 400 22px/28px var(--font-serif);
	}
	.app-intro {
		display: grid;
		gap: var(--space-1);
	}
	.app-intro :global(h1),
	.app-intro .text-eyebrow {
		margin: 0;
	}
	.app-intro__meta {
		margin: var(--space-1) 0 0;
		font-size: 13px;
		line-height: 18px;
		color: var(--text-muted);
	}
	.app-intro__who {
		color: var(--text-secondary);
	}
	.app-dot {
		margin: 0 0.45em;
		opacity: 0.5;
	}
	.app-photo {
		margin: 0;
		height: 128px;
		border-radius: var(--radius-lg);
		overflow: hidden;
	}
	.app-photo img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	@media (prefers-reduced-motion: no-preference) {
		.app-photo img {
			animation: app-drift 18s ease-in-out infinite alternate;
		}
	}
	@keyframes app-drift {
		from {
			transform: scale(1.08);
		}
		to {
			transform: scale(1);
		}
	}
	.app-footnote {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: var(--space-2);
		align-items: start;
		margin: var(--space-3) 0 0;
		font-size: 13px;
		line-height: 18px;
		color: var(--text-muted);
	}
	.app-footnote > :global(.tj-icon) {
		margin-top: 1px;
		color: var(--icon);
	}
	.app-center {
		text-align: center;
	}
	.app-wrap {
		overflow-wrap: anywhere;
	}
	/* "Was due 27 Nov · 16 days overdue": said once, in the overdue colour. */
	.app-overdue {
		color: var(--status-overdue-word, var(--status-attention-text));
	}
	/* The section's heading, and a short line under it. */
	.app-sectionhead {
		display: grid;
		gap: 2px;
		margin-bottom: var(--space-3);
	}
	.app-sectionhead > :global(h2),
	.app-sectionhead__sub {
		margin: 0;
	}
	.app-sectionhead__sub {
		font-size: 13px;
		line-height: 18px;
		color: var(--text-muted);
	}
	/* Who is signed in, and Sign out: at the end of the page, not in the header. */
	.app-account {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
	}
	.app-account > p {
		margin: 0;
		flex: 1 1 16rem;
	}
	.app-signout {
		min-height: 44px;
	}
	.app-tasks {
		display: grid;
		gap: var(--space-3);
	}
	/* One task: a whole row to press, at least 72px tall. Square corners like every button. */
	.app-task {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		gap: var(--space-3);
		align-items: center;
		min-height: 72px;
		padding: var(--space-3) var(--space-4);
		background: var(--surface);
		color: var(--text-primary);
		border: var(--border-control) solid var(--border-strong);
		border-radius: var(--radius-lg);
		text-decoration: none;
	}
	.app-task:hover {
		background-image: linear-gradient(var(--state-hover), var(--state-hover));
	}
	.app-task > :global(.tj-icon:first-child) {
		color: var(--icon);
	}
	.app-task > :global(.tj-icon:last-child) {
		color: var(--text-muted);
	}
	.app-task__text {
		display: grid;
		gap: 2px;
	}
	.app-task__text strong {
		font: 600 17px/24px var(--font-sans);
	}
	.app-task__text span {
		font-size: 14px;
		line-height: 20px;
		color: var(--text-secondary);
	}
	/* The main action: the pastel gold primary (field-app.css), 11px corners, a quiet subtitle. */
	.app-task--primary {
		border-color: transparent;
		border-radius: 11px;
		color: #0b1633;
	}
	.app-task--primary > :global(.tj-icon) {
		color: #0b1633 !important;
	}
	.app-task--primary .app-task__text span {
		color: #33456b !important;
	}
	.app-task.is-attention {
		background: var(--status-attention-bg);
		border-color: var(--status-attention-border);
	}
	.app-task.is-attention > :global(.tj-icon:first-child) {
		color: var(--status-attention-icon);
	}
	.app-task.is-attention .app-task__text strong {
		color: var(--status-attention-text);
	}
</style>
