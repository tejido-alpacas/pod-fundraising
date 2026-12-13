import { depositView, type DepositView } from '#lib/campaign-site/server/deposits.ts';
import { error } from '@sveltejs/kit';
import {
	confirmationStrength,
	evidenceFileStates,
	isConfirmed,
	shownRelationship,
	type Entry
} from '@tejido/contracts';
import {
	evidenceStoreOrigin,
	getCampaign,
	getEntry,
	getMilestone,
	getParty,
	listDepositStatuses,
	listEntries,
	listNotPublicEvidence,
	takesDocumentsOnly
} from '@tejido/db';
import { sameTwin } from '@tejido/qatom';
import type { PageServerLoad } from './$types';

// The proof page (A2): the receipt behind one entry, for a donor who wants to check a report
// for themselves. Everything returned here is shown to the public, so it is built field by
// field: no reporter code, no email address and no primary wallet ever leaves this file.
//
// Each attached file is passed through `evidenceFileStates` (@tejido/contracts) before it may
// be shown. The check-in endpoint saves an entry even when its evidence is wrong (as
// `incomplete`), so an entry's own URL is never trusted here; and a file its uploader marked
// not public leaves this file as their words about it and its SHA-256, never its address.

/** Every input the contracts define for the item, except the private reporter code. */
function filedInputs(entry: Entry) {
	if (entry.item === 'log_work') {
		const { summary, status, period, percent_complete, location } = entry.inputs;
		return {
			item: entry.item,
			summary,
			status: status ?? null,
			period: period ?? null,
			percentComplete: percent_complete ?? null,
			location: location ?? null
		};
	}
	const { claim, summary, quantity, unit, amount_spent, location } = entry.inputs;
	return {
		item: entry.item,
		claim,
		summary,
		quantity: quantity ?? null,
		unit: unit ?? null,
		amountSpent: amount_spent ?? null,
		location: location ?? null
	};
}

export const load: PageServerLoad = async ({ params, locals }) => {
	const { db, config } = locals.ctx;

	const campaign = await getCampaign(db, params.campaignId);
	if (!campaign) error(404, 'No such campaign');

	// An entry id is unique across campaigns, so the address could name an entry under the
	// wrong campaign. That is not found, not shown under a campaign it does not belong to.
	const entry = await getEntry(db, params.entryId);
	if (!entry || entry.campaignId !== campaign.id) error(404, 'No such entry');

	const [milestone, filer, deposits] = await Promise.all([
		getMilestone(db, campaign.id, entry.milestoneId),
		getParty(db, entry.partyId),
		listDepositStatuses(db, campaign.id, { entryId: entry.id })
	]);
	// The database requires both, so their absence is a fault of ours, not a missing page.
	if (!milestone || !filer) error(500, 'This entry is missing its milestone or its filer');

	// The deposit, and which of the three states it is in. `refund` is the older, finer wording
	// the page was written against; `state` and `label` are the ones to show.
	const [paid] = deposits.deposits;
	let deposit:
		(DepositView & { refund: 'returned' | 'held' | 'being_returned' | 'outcome_unknown' }) | null =
		null;
	if (paid) {
		deposit = {
			...depositView(paid),
			refund:
				paid.state === 'refunded'
					? 'returned'
					: paid.outstandingReason === 'outcome_unknown'
						? 'outcome_unknown'
						: // A refund left `started` has not recorded an answer.
							paid.outstandingReason === 'in_progress'
							? 'being_returned'
							: 'held'
		};
	}

	// The receipt. The agent wallet is the one deposits are paid from, so it is the one the
	// paying wallet is compared with. `sameTwin` is the comparison the reconciler uses.
	const registeredWallet: string | null = filer.agentWalletHostname;
	const walletsMatch =
		entry.payingWallet !== null && registeredWallet !== null
			? sameTwin(entry.payingWallet, registeredWallet)
			: null;

	const documentsOnly = takesDocumentsOnly(milestone.kind);
	const photos = entry.inputs.photos ?? [];
	const evidence = evidenceFileStates(photos, {
		storeOrigin: evidenceStoreOrigin(config),
		documentsOnly,
		notPublic: await listNotPublicEvidence(
			db,
			photos.map((photo) => photo.sha256)
		)
	});

	// The milestone card: where the milestone stands, its latest reported progress, and who
	// confirms it. Due dates are calendar dates with no time zone; late from the day after.
	const [confirmer, entries] = await Promise.all([
		getParty(db, milestone.confirmerPartyId),
		// Newest first.
		listEntries(db, campaign.id)
	]);
	const today = new Date().toISOString().slice(0, 10);
	const confirmed = isConfirmed(milestone);
	const latestLog = entries.find(
		(other): other is Extract<Entry, { item: 'log_work' }> =>
			other.milestoneId === milestone.id && other.item === 'log_work'
	);

	return {
		/** The server's date, so the page writes dates the same on the server and in the browser. */
		today,
		campaign: {
			id: campaign.id,
			title: campaign.title,
			creatorName: campaign.creatorName,
			demo: campaign.demo
		},
		entry: {
			id: entry.id,
			status: entry.status,
			statusReason: entry.statusReason,
			filedAt: entry.filedAt,
			updatedAt: entry.updatedAt
		},
		filed: filedInputs(entry),
		milestone: {
			id: milestone.id,
			position: milestone.position,
			title: milestone.title,
			kind: milestone.kind,
			state: milestone.state,
			dueDate: milestone.dueDate,
			confirmed,
			confirmedAt: milestone.confirmedAt,
			/** The confirmation strength to show. Null until the milestone is confirmed. */
			strength: confirmationStrength(milestone, confirmer),
			// Overdue: the due date has passed and nobody has confirmed it. Nothing else is assumed.
			daysLate:
				!confirmed && milestone.dueDate < today
					? Math.round((Date.parse(today) - Date.parse(milestone.dueDate)) / 86_400_000)
					: 0,
			/** The reporter's own figure from the latest work log. Tejido never computes one. */
			percentReported: latestLog?.inputs.percent_complete ?? null
		},
		/** The person named to confirm the milestone: who they are, never how to reach them. */
		confirmer: confirmer
			? {
					name: confirmer.name,
					title: confirmer.title,
					// Never `independent` unless recorded: unrecorded is shown as `stakeholder`.
					relationship: shownRelationship(confirmer),
					relationshipReason: confirmer.relationshipReason
				}
			: null,
		filer: {
			name: filer.name,
			title: filer.title,
			role: filer.role,
			// Never `independent` unless recorded: unrecorded is shown as `stakeholder`.
			relationship: shownRelationship(filer),
			relationshipReason: filer.relationshipReason
		},
		receipt: {
			twistId: entry.twistId,
			stampedAt: entry.stampedAt,
			payingWallet: entry.payingWallet,
			registeredWallet,
			walletsMatch
		},
		deposit,
		evidence,
		documentsOnly
	};
};
