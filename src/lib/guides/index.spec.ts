import { describe, expect, it } from 'vitest';
import {
	GROUPS,
	GUIDES,
	groupOf,
	guidesInGroup,
	neighbours,
	readyGuides,
	type Guide
} from '#lib/guides/index.ts';
import { HEAD_MODEL } from '#lib/guides/head/model.ts';

describe('Guide list', () => {
	it('has the five groups in order', () => {
		expect(GROUPS.map((group) => group.title)).toEqual([
			'Forms',
			'Light and colour',
			'Face',
			'Body',
			'Beyond'
		]);
	});

	it('has 18 Guides in Learn path order', () => {
		expect(GUIDES.map((guide) => guide.title)).toEqual([
			'Perspective',
			'Organic forms',
			'Clothing folds',
			'Hair',
			'Light and shadow',
			'Colour',
			'Composition',
			'Head',
			'Eyes',
			'Nose',
			'Ears',
			'Mouth',
			'Torso',
			'Body',
			'Hand',
			'Foot',
			'Animals',
			'Items'
		]);
	});

	it('gives every Guide a unique id', () => {
		expect(new Set(GUIDES.map((guide) => guide.id)).size).toBe(GUIDES.length);
	});

	it('puts every Guide in a group that exists', () => {
		const groupIds = GROUPS.map((group) => group.id);
		for (const guide of GUIDES) expect(groupIds).toContain(guide.group);
	});
});

const ready = {
	status: 'ready',
	drawingSources: [],
	technicalSources: [],
	model: () => Promise.resolve(HEAD_MODEL)
} as const;

const fixture: Guide[] = [
	{ id: 'a', group: 'forms', title: 'A', blurb: '', ...ready },
	{ id: 'b', group: 'forms', title: 'B', blurb: '', status: 'soon' },
	{ id: 'c', group: 'face', title: 'C', blurb: '', ...ready },
	{ id: 'd', group: 'body', title: 'D', blurb: '', ...ready }
];

describe('readyGuides', () => {
	it('keeps only ready Guides, in Learn path order', () => {
		expect(readyGuides(fixture).map((guide) => guide.id)).toEqual(['a', 'c', 'd']);
	});

	it('finds only head in the real list', () => {
		expect(readyGuides().map((guide) => guide.id)).toEqual(['head']);
	});

	it('gives head its drawing sources, Loomis first, then Proko, and its technical ones', () => {
		const { drawingSources, technicalSources } = readyGuides()[0]!;
		expect(drawingSources.slice(0, 2).map(({ author }) => author)).toEqual([
			'Andrew Loomis',
			'Proko'
		]);
		expect(technicalSources.map(({ author }) => author)).toContain('MakeHuman');
		const urls = [...drawingSources, ...technicalSources].map(({ url }) => url);
		expect(new Set(urls).size).toBe(urls.length);
	});

	it('loads the head model on demand', async () => {
		expect(await readyGuides()[0]?.model()).toBe(HEAD_MODEL);
	});
});

describe('guidesInGroup', () => {
	it('returns the Guides of one group in Learn path order', () => {
		expect(guidesInGroup('forms', fixture).map((guide) => guide.id)).toEqual(['a', 'b']);
	});

	it('returns the Face Guides of the real list', () => {
		expect(guidesInGroup('face').map((guide) => guide.title)).toEqual([
			'Head',
			'Eyes',
			'Nose',
			'Ears',
			'Mouth'
		]);
	});
});

describe('neighbours', () => {
	it('skips soon Guides to find the previous and next ready Guide', () => {
		const { previous, next } = neighbours('c', fixture);
		expect(previous?.id).toBe('a');
		expect(next?.id).toBe('d');
	});

	it('has no previous at the start and no next at the end of the path', () => {
		expect(neighbours('a', fixture).previous).toBeUndefined();
		expect(neighbours('d', fixture).next).toBeUndefined();
	});

	it('has no neighbours for a Guide that is not ready', () => {
		expect(neighbours('b', fixture)).toEqual({ previous: undefined, next: undefined });
	});

	it('finds none in the real list while head is the only ready Guide', () => {
		expect(neighbours('head')).toEqual({ previous: undefined, next: undefined });
	});

	it('links ready Guides of the real list across groups', () => {
		const list = GUIDES.map((guide) =>
			['hair', 'eyes'].includes(guide.id) ? { ...guide, ...ready } : guide
		);
		const { previous, next } = neighbours('head', list);
		expect(previous?.title).toBe('Hair');
		expect(next?.title).toBe('Eyes');
	});
});

describe('groupOf', () => {
	it('returns the group a Guide belongs to', () => {
		expect(groupOf(GUIDES.find((guide) => guide.id === 'head')!).title).toBe('Face');
	});
});
