// The home page's photo: only one donors are already shown, against the real local D1.
import type { Entry, Milestone } from '@tejido/contracts';
import { fixtures } from '@tejido/contracts/fixtures';
import { recordEvidenceUpload } from '@tejido/db';
import { createTestDatabase, type TestDatabase } from '@tejido/db/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { latestPublicPhoto } from './home-photo.ts';

const ORIGIN = 'https://app.tejido.test';
const config = { OIDC_REDIRECT_URI: `${ORIGIN}/auth/callback` };
const A = 'a'.repeat(64);
const B = 'b'.repeat(64);
const NOW = '2026-11-01T10:00:00.000Z';
const contractor = fixtures.parties[0]!;
const walls = fixtures.milestones.find((milestone) => milestone.id === 'm2-walls')!;
type WorkLog = Extract<Entry, { item: 'log_work' }>;
const base = fixtures.entries.find(
	(entry): entry is WorkLog => entry.milestoneId === walls.id && entry.item === 'log_work'
)!;

/** A filed entry on the walls milestone with one photo in Tejido's store. */
function entry(
	id: string,
	sha256: string,
	filedAt: string,
	change: Partial<Pick<WorkLog, 'status' | 'milestoneId'>> & { url?: string } = {}
): WorkLog {
	const { url = `${ORIGIN}/evidence/${sha256}.jpg`, ...rest } = change;
	return {
		...base,
		id,
		status: 'filed',
		filedAt,
		inputs: { ...base.inputs, photos: [{ url, sha256, caption: `Photo ${id}` }] },
		...rest
	};
}
const milestones: Milestone[] = fixtures.milestones;

let test: TestDatabase;
beforeEach(async () => {
	test = await createTestDatabase({ seed: true });
});
afterEach(() => test?.destroy());

describe('latestPublicPhoto', () => {
	it('picks the newest photo donors are shown', async () => {
		const older = entry('older', A, '2026-11-01T10:00:00.000Z');
		const newer = entry('newer', B, '2026-11-02T10:00:00.000Z');
		expect(await latestPublicPhoto(test.db, config, [older, newer], milestones)).toEqual({
			url: `${ORIGIN}/evidence/${B}.jpg`,
			caption: 'Photo newer'
		});
	});

	it('skips flagged and incomplete reports', async () => {
		const shown = entry('shown', A, '2026-11-01T10:00:00.000Z');
		const flagged = entry('flagged', B, '2026-11-02T10:00:00.000Z', { status: 'flagged' });
		const incomplete = entry('incomplete', B, '2026-11-03T10:00:00.000Z', {
			status: 'incomplete'
		});
		const photo = await latestPublicPhoto(
			test.db,
			config,
			[shown, flagged, incomplete],
			milestones
		);
		expect(photo?.url).toBe(`${ORIGIN}/evidence/${A}.jpg`);
	});

	it('skips a photo its uploader marked not public', async () => {
		await recordEvidenceUpload(test.db, {
			sha256: B,
			partyId: contractor.id,
			choice: {
				visibility: 'not_public',
				kind: 'Class list',
				reason: 'It has pupils’ names on it.'
			},
			alreadyStored: false,
			now: '2026-11-02T10:00:00.000Z'
		});
		const shown = entry('shown', A, '2026-11-01T10:00:00.000Z');
		const hidden = entry('hidden', B, '2026-11-02T10:00:00.000Z');
		const photo = await latestPublicPhoto(test.db, config, [shown, hidden], milestones);
		expect(photo?.url).toBe(`${ORIGIN}/evidence/${A}.jpg`);
	});

	it('shows no photo from outside Tejido’s store, on a documents-only milestone, or of an unknown milestone', async () => {
		const foreign = entry('foreign', A, NOW, {
			url: `https://elsewhere.example/evidence/${A}.jpg`
		});
		const documentsOnly = milestones.map((milestone) =>
			milestone.id === walls.id ? { ...milestone, kind: 'funds_handover' as const } : milestone
		);
		const unknown = entry('unknown', A, '2026-11-01T10:00:00.000Z', { milestoneId: 'nowhere' });
		expect(await latestPublicPhoto(test.db, config, [foreign], milestones)).toBeNull();
		expect(
			await latestPublicPhoto(test.db, config, [entry('e', A, NOW)], documentsOnly)
		).toBeNull();
		expect(await latestPublicPhoto(test.db, config, [unknown], milestones)).toBeNull();
		expect(await latestPublicPhoto(test.db, config, [], milestones)).toBeNull();
	});
});
