/**
 * The home page's opening lines: the greeting, who confirms the work, and the milestone thread.
 * Track B owns this file.
 *
 * Safe in the browser: no server-only import. Everything here comes from real records; nothing
 * is filled in when a record is missing.
 */
import type { Milestone, Party } from '@tejido/contracts';
import { daysOverdue, milestoneState } from '@tejido/ui';

/** "Good morning", "Good afternoon" or "Good evening", for an hour of the person's own day. */
export function greetingFor(hour: number): string {
	if (hour < 12) return 'Good morning';
	if (hour < 18) return 'Good afternoon';
	return 'Good evening';
}

/** Someone named to confirm this person's work: their name and what they are, as they gave it. */
export interface Confirmer {
	name: string;
	title: string;
}

/**
 * Who is named to confirm this party's own milestones, without the party itself, once each.
 *
 * Only for the App, where everyone looking is part of the campaign: the owner's decision of
 * 13 December 2026 is that people on a campaign see each other's full names. What the public
 * sees of a real campaign's confirmers is decided on the Campaign Site.
 */
export function confirmersOf(
	milestones: readonly Pick<Milestone, 'ownerPartyId' | 'confirmerPartyId'>[],
	parties: readonly Pick<Party, 'id' | 'name' | 'title'>[],
	partyId: string
): Confirmer[] {
	const ids = new Set(
		milestones
			.filter((milestone) => milestone.ownerPartyId === partyId)
			.map((milestone) => milestone.confirmerPartyId)
			.filter((id) => id !== partyId)
	);
	return parties
		.filter((party) => ids.has(party.id))
		.map((party) => ({ name: party.name, title: party.title }));
}

/** One knot on the milestone thread. */
export interface Knot {
	position: number;
	status: ReturnType<typeof milestoneState>;
	overdue: boolean;
	/** The next milestone this person has to act on. */
	next: boolean;
}

/** Every milestone of the campaign, in order, as knots on one thread. */
export function milestoneThread(
	milestones: readonly Milestone[],
	reportedOn: ReadonlySet<string>,
	today: string,
	nextId: string | undefined
): Knot[] {
	return [...milestones]
		.sort((a, b) => a.position - b.position)
		.map((milestone) => ({
			position: milestone.position,
			status: milestoneState(milestone, reportedOn.has(milestone.id)),
			overdue: daysOverdue(milestone, today) > 0,
			next: milestone.id === nextId
		}));
}
