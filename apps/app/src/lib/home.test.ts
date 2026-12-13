import { fixtureMilestones } from '@tejido/contracts/fixtures';
import { describe, expect, it } from 'vitest';
import { greetingFor, milestoneThread } from './home.ts';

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
