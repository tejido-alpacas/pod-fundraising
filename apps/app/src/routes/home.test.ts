// The home page and the header on every page: their own load functions, run against a real,
// migrated, seeded local D1. Each kind of viewer gets what they need and nothing private.
//
// Nothing reaches the network: `fetch` is replaced by a stub that fails the test if anything
// calls it, and the Qatom clients are replaced by one that fails the test if anything touches
// them. Showing a page must never talk to Qatom.
import { fixtures } from '@tejido/contracts/fixtures';
import { campaigns, parties } from '@tejido/db';
import { createTestDatabase, type TestDatabase } from '@tejido/db/testing';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '#lib/server/session.ts';
import { load as layoutLoad } from './+layout.server.ts';
import { load as pageLoad } from './+page.server.ts';

const contractor = fixtures.parties[0]!;
const supplier = fixtures.parties[1]!;
const headTeacher = fixtures.parties[2]!;

const sessionFor = (party: typeof contractor): Session => ({
	sub: `qatom-user-${party.id}`,
	email: party.email,
	partyId: party.id
});
const noParty: Session = { sub: 'qatom-user-9', email: 'someone@else.example', partyId: null };

let test: TestDatabase;
const fetchStub = vi.fn(() => Promise.reject(new Error('a test reached the network')));
const touchedQatom = vi.fn();
/** Any use of a Qatom client is recorded, then fails. */
const qatom = new Proxy(
	{},
	{
		get: (_, name) => {
			touchedQatom(name);
			throw new Error(`a test touched Qatom: ${String(name)}`);
		}
	}
);

beforeEach(async () => {
	test = await createTestDatabase({ seed: true });
	vi.stubGlobal('fetch', fetchStub);
	// Only the clock is replaced, so "overdue" does not depend on the day the tests run.
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(new Date('2026-11-14T12:00:00.000Z'));
});

afterEach(async () => {
	expect(fetchStub).not.toHaveBeenCalled();
	expect(touchedQatom).not.toHaveBeenCalled();
	vi.useRealTimers();
	vi.unstubAllGlobals();
	await test.destroy();
});

// A whole RequestEvent cannot be built outside SvelteKit; these loads use only `locals`.
const config = { OIDC_REDIRECT_URI: 'https://app.tejido.test/auth/callback' };
const locals = (session: Session | null) => ({
	locals: { ctx: { db: test.db, config, qatom }, session }
});
const home = (session: Session | null) =>
	pageLoad(locals(session) as unknown as Parameters<typeof pageLoad>[0]);
const header = (session: Session | null) =>
	layoutLoad(locals(session) as unknown as Parameters<typeof layoutLoad>[0]);

/**
 * Everything that must never be sent to a browser, for every party in the fixtures. `named` are
 * the parties whose name, and only their name, the viewer may be sent: whoever confirms the
 * viewer's own milestones (the owner, 13 December 2026).
 */
function expectNothingPrivate(
	sent: unknown,
	viewer: typeof contractor | null,
	named: readonly (typeof contractor)[] = []
) {
	const text = JSON.stringify(sent);
	for (const party of fixtures.parties) {
		expect(text).not.toContain(party.reporterCode);
		if (party.agentWalletHostname) expect(text).not.toContain(party.agentWalletHostname);
		if (party.primaryWalletHostname) expect(text).not.toContain(party.primaryWalletHostname);
		// A person sees their own email address and nobody else's.
		if (party.id !== viewer?.id) {
			expect(text).not.toContain(party.email);
			if (!named.includes(party)) expect(text).not.toContain(party.name);
		}
	}
	expect(text).not.toContain(fixtures.campaign.creatorEmail);
	expect(text).not.toMatch(/token/i);
}

describe('the home page', () => {
	it('tells someone who is not signed in only that', async () => {
		expect(await home(null)).toEqual({ viewer: 'signed_out' });
	});

	it('tells someone signed in without a campaign so, with their own email only', async () => {
		const sent = await home(noParty);
		expect(sent).toEqual({ viewer: 'no_party', email: noParty.email });
		expectNothingPrivate(sent, null);
	});

	it('treats a session for a party that no longer exists as not on a campaign', async () => {
		const sent = await home({ ...noParty, partyId: 'nobody' });
		expect(sent).toEqual({ viewer: 'no_party', email: noParty.email });
	});

	it('shows the contractor their campaign and the milestone they owe next', async () => {
		const sent = await home(sessionFor(contractor));
		expect(sent).toEqual({
			viewer: 'party',
			email: contractor.email,
			party: {
				id: contractor.id,
				name: contractor.name,
				title: contractor.title,
				role: 'third_party',
				walletsLinked: true
			},
			campaign: { title: fixtures.campaign.title, cadence: fixtures.campaign.cadence },
			incompleteReports: 0,
			milestones: [
				{
					id: 'm1-foundation',
					position: 1,
					title: 'Foundation and floor slab',
					dueDate: '2026-10-30',
					part: 'owes',
					step: 'done',
					status: 'confirmed',
					overdueDays: 0,
					overdue: false
				},
				{
					id: 'm2-walls',
					position: 2,
					title: 'Walls up to roof height',
					dueDate: '2026-11-27',
					part: 'owes',
					step: 'claim',
					status: 'in-progress',
					overdueDays: 0,
					overdue: false
				}
			],
			// Who confirms their work, by name: they are both on the campaign.
			confirmers: [{ name: headTeacher.name, title: headTeacher.title }],
			// Every milestone of the campaign, as the campaign page shows it; their next one marked.
			thread: [
				{ position: 1, status: 'confirmed', overdue: false, next: false },
				{ position: 2, status: 'in-progress', overdue: false, next: true },
				{ position: 3, status: 'claimed', overdue: false, next: false }
			],
			// The fixtures' photos are not in Tejido's store, so donors are not shown them.
			photo: null
		});
		expectNothingPrivate(sent, contractor, [headTeacher]);
	});

	it('marks a milestone overdue once its date has passed without a claim', async () => {
		vi.setSystemTime(new Date('2026-11-28T00:00:01.000Z'));
		expect(await home(sessionFor(contractor))).toMatchObject({
			viewer: 'party',
			milestones: [
				// A finished milestone is never overdue, however old.
				{ id: 'm1-foundation', step: 'done', overdueDays: 0, overdue: false },
				{ id: 'm2-walls', step: 'claim', status: 'in-progress', overdueDays: 1, overdue: true }
			]
		});
	});

	it('tells the supplier one report is incomplete and their claim is waiting', async () => {
		const sent = await home(sessionFor(supplier));
		expect(sent).toMatchObject({
			viewer: 'party',
			incompleteReports: 1,
			confirmers: [{ name: headTeacher.name, title: headTeacher.title }],
			milestones: [
				{
					id: 'm3-books-delivered',
					title: 'Books delivered',
					dueDate: '2026-11-20',
					part: 'owes',
					step: 'waiting',
					status: 'claimed',
					overdueDays: 0,
					overdue: false
				}
			]
		});
		// The head teacher's name, never the contractor's: they confirm nothing of the supplier's.
		expectNothingPrivate(sent, supplier, [headTeacher]);
	});

	it('shows the confirmer what is waiting for them to confirm', async () => {
		const sent = await home(sessionFor(headTeacher));
		expect(sent).toMatchObject({
			viewer: 'party',
			party: { role: 'confirmer' },
			incompleteReports: 0,
			// Soonest first.
			milestones: [
				{ id: 'm1-foundation', part: 'confirms', step: 'done', overdue: false },
				{ id: 'm3-books-delivered', part: 'confirms', step: 'confirm', overdue: false },
				{ id: 'm2-walls', part: 'confirms', step: 'waiting', overdue: false }
			]
		});
		expectNothingPrivate(sent, headTeacher);
	});

	it('counts the days a claimed milestone is late for the confirmer, without calling it theirs to claim', async () => {
		vi.setSystemTime(new Date('2026-11-23T12:00:00.000Z'));
		expect(await home(sessionFor(headTeacher))).toMatchObject({
			milestones: [
				{ id: 'm1-foundation', status: 'confirmed', overdueDays: 0 },
				{ id: 'm3-books-delivered', status: 'claimed', overdueDays: 3, overdue: false },
				{ id: 'm2-walls', overdueDays: 0 }
			]
		});
	});

	it('sends only whether a milestone has been reported on, never the reports', async () => {
		const text = JSON.stringify(await home(sessionFor(headTeacher)));
		for (const entry of fixtures.entries) {
			expect(text).not.toContain(entry.id);
			expect(text).not.toContain(entry.inputs.summary);
		}
	});

	it('says when a party has not linked their wallets yet', async () => {
		await test.db
			.update(parties)
			.set({ agentWalletHostname: null, primaryWalletHostname: null })
			.where(eq(parties.id, contractor.id));
		expect(await home(sessionFor(contractor))).toMatchObject({
			viewer: 'party',
			party: { walletsLinked: false }
		});
	});
});

describe('the header on every page', () => {
	it('says when the party’s campaign is a demo, and not when it is real', async () => {
		expect(await header(sessionFor(contractor))).toMatchObject({ nav: { demo: true } });
		await test.db.update(campaigns).set({ demo: false });
		expect(await header(sessionFor(contractor))).toMatchObject({ nav: { demo: false } });
	});

	it('has nothing for someone who is not signed in', async () => {
		expect(await header(null)).toEqual({ nav: null });
	});

	it('shows only the email of someone who is not on a campaign', async () => {
		expect(await header(noParty)).toEqual({ nav: { email: noParty.email, party: null } });
		expect(await header({ ...noParty, partyId: 'nobody' })).toEqual({
			nav: { email: noParty.email, party: null }
		});
	});

	it('shows a party their name and no reports to fix when none is incomplete', async () => {
		const sent = await header(sessionFor(contractor));
		expect(sent).toEqual({
			nav: {
				email: contractor.email,
				party: { name: contractor.name, incompleteReports: 0 },
				// The fixture campaign is an example.
				demo: true
			}
		});
		expectNothingPrivate(sent, contractor);
	});

	it('counts the incomplete reports of the party looking, and nobody else', async () => {
		const sent = await header(sessionFor(supplier));
		expect(sent).toEqual({
			nav: {
				email: supplier.email,
				party: { name: supplier.name, incompleteReports: 1 },
				demo: true
			}
		});
		expectNothingPrivate(sent, supplier);
		expect(await header(sessionFor(headTeacher))).toMatchObject({
			nav: { party: { incompleteReports: 0 } }
		});
	});
});
