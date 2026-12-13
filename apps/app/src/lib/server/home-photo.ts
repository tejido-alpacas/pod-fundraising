/**
 * The photo at the top of the home page: the most recent photo filed on this campaign that
 * donors are shown too. Track B owns this file.
 *
 * Only a photo that passes every check the Campaign Site applies before showing one to donors
 * (`evidenceFileStates`): held in Tejido's store with a matching fingerprint, not on a
 * documents-only milestone, and not marked not public by its uploader. Flagged and incomplete
 * reports are skipped. With no such photo there is no photo: nothing is put in its place.
 */
import { evidenceFileStates, type Entry, type Milestone } from '@tejido/contracts';
import {
	evidenceStoreOrigin,
	listNotPublicEvidence,
	takesDocumentsOnly,
	type Executor
} from '@tejido/db';
import type { Config } from '@tejido/config';

export interface HomePhoto {
	url: string;
	/** What the uploader said the photo shows. Null when they said nothing. */
	caption: string | null;
}

export async function latestPublicPhoto(
	db: Executor,
	config: Pick<Config, 'OIDC_REDIRECT_URI'>,
	entries: readonly Entry[],
	milestones: readonly Milestone[]
): Promise<HomePhoto | null> {
	const shown = entries
		.filter((entry) => entry.status === 'filed' || entry.status === 'verified')
		.filter((entry) => (entry.inputs.photos ?? []).length > 0)
		.sort((a, b) => b.filedAt.localeCompare(a.filedAt));
	if (shown.length === 0) return null;

	const notPublic = await listNotPublicEvidence(
		db,
		shown.flatMap((entry) => (entry.inputs.photos ?? []).map((photo) => photo.sha256))
	);
	const kinds = new Map(milestones.map((milestone) => [milestone.id, milestone.kind]));
	const storeOrigin = evidenceStoreOrigin(config);

	for (const entry of shown) {
		const kind = kinds.get(entry.milestoneId);
		const states = evidenceFileStates(entry.inputs.photos, {
			storeOrigin,
			// Without the milestone we cannot tell whether pictures are allowed: show none.
			documentsOnly: kind === undefined || takesDocumentsOnly(kind),
			notPublic
		});
		for (const state of states) {
			if (state.state === 'shown' && state.kind === 'photo') {
				return { url: state.url, caption: state.caption };
			}
		}
	}
	return null;
}
