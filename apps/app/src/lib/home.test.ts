import { fixtureMilestones, fixtureParties } from '@tejido/contracts/fixtures';
import { describe, expect, it } from 'vitest';
import { confirmersOf, greetingFor, milestoneThread } from './home.ts';

describe('greetingFor', () => {
	it('says good morning before noon, good afternoon until six, good evening after', () => {
		expect(greetingFor(0)).toBe('Good morning');
		expect(greetingFor(11)).toBe('Good morning');
		expect(greetingFor(12)).toBe('Good afternoon');
		expect(greetingFor(17)).toBe('Good afternoon');
		expect(greetingFor(18)).toBe('Good evening');
		expect(greetingFor(23)).toBe('Good evening');
	});
});

describe('confirmersOf', () => {
	it('names who confirms the party’s own milestones, with what they are, once each', () => {
		expect(confirmersOf(fixtureMilestones, fixtureParties, 'contractor')).toEqual([
			{ name: 'Yvonne Campbell', title: 'Head teacher, Mangrove Bay Primary School' }
		]);
	});

	it('never names the party itself, and nobody for a party that owes nothing', () => {
		expect(confirmersOf(fixtureMilestones, fixtureParties, 'head-teacher')).toEqual([]);
		const own = fixtureMilestones.map((m) => ({ ...m, confirmerPartyId: m.ownerPartyId }));
		expect(confirmersOf(own, fixtureParties, 'contractor')).toEqual([]);
	});
});

describe('milestoneThread', () => {
	it('lists every milestone in order, with its state, and marks the next one', () => {
		const reported = new Set(['m2-walls']);
		const knots = milestoneThread(
			[...fixtureMilestones].reverse(),
			reported,
			'2026-12-13',
			'm2-walls'
		);
		expect(knots.map((knot) => knot.position)).toEqual(
			fixtureMilestones.map((m) => m.position).sort((a, b) => a - b)
		);
		expect(knots.filter((knot) => knot.next)).toHaveLength(1);
	});
});
