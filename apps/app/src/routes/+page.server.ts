/**
 * The home page: who you are here, what is due next, and where to go. Track B owns this file.
 */
import {
	getCampaign,
	getParty,
	listEntries,
	listIncompleteEntries,
	listMilestones,
	listParties
} from '@tejido/db';
import { needsYou, partyMilestones } from '#lib/due.ts';
import { confirmersOf, milestoneThread } from '#lib/home.ts';
import { latestPublicPhoto } from '#lib/server/home-photo.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const { session } = locals;
	if (!session) return { viewer: 'signed_out' as const };

	const { db } = locals.ctx;
	const party = session.partyId ? await getParty(db, session.partyId) : undefined;
	const campaign = party ? await getCampaign(db, party.campaignId) : undefined;
	if (!party || !campaign) return { viewer: 'no_party' as const, email: session.email };

	const [milestones, incomplete, entries, parties] = await Promise.all([
		listMilestones(db, campaign.id),
		listIncompleteEntries(db, party.id),
		listEntries(db, campaign.id),
		listParties(db, campaign.id)
	]);
	// Only whether anything has been filed on a milestone leaves here, never the entries.
	const reportedOn = new Set(entries.map((entry) => entry.milestoneId));
	const today = new Date().toISOString().slice(0, 10);
	const mine = partyMilestones(milestones, party.id, reportedOn, today);
	const next = mine.find((milestone) => needsYou(milestone.step));

	// Shown so the person can tell who they are signed in as, on which campaign, and what is
	// theirs to do. Never the wallet hostnames, the reporter code or the tokens. Of the other
	// parties, only the name and title of whoever confirms this person's own milestones: people
	// on a campaign see each other's names (the owner, 13 December 2026). Of the campaign as a
	// whole, only what its public page shows: where each milestone stands, and the latest photo
	// donors can see.
	return {
		viewer: 'party' as const,
		email: session.email,
		party: {
			id: party.id,
			name: party.name,
			title: party.title,
			role: party.role,
			walletsLinked: party.agentWalletHostname !== null && party.primaryWalletHostname !== null
		},
		campaign: { title: campaign.title, cadence: campaign.cadence },
		incompleteReports: incomplete.length,
		// What is theirs to do is worked out in one place: `#lib/due.ts`.
		milestones: mine,
		confirmers: confirmersOf(milestones, parties, party.id),
		thread: milestoneThread(milestones, reportedOn, today, next?.id),
		photo: await latestPublicPhoto(db, locals.ctx.config, entries, milestones)
	};
};
