/**
 * The home page's opening lines: the greeting and the milestone thread.
 * Track B owns this file.
 *
 * Safe in the browser: no server-only import. Everything here comes from real records; nothing
 * is filled in when a record is missing.
 */
import type { Milestone } from '@tejido/contracts';
import { daysOverdue, milestoneState } from '@tejido/ui';

/** "Good morning", "Good afternoon" or "Good evening", for an hour of the person's own day. */
export function greetingFor(hour: number): string {
	if (hour < 12) return 'Good morning';
	if (hour < 18) return 'Good afternoon';
	return 'Good evening';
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
