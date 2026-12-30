import type { GuideModel } from '#lib/guides/lesson.ts';

export type GroupId = 'forms' | 'colour' | 'face' | 'body' | 'beyond';

export interface Group {
	id: GroupId;
	title: string;
	pastel: `--tint-${GroupId}`;
}

export interface Source {
	author: string;
	title: string;
	url: string;
}

interface GuideBase {
	id: string;
	group: GroupId;
	title: string;
	blurb: string;
}

export type ReadyGuide = GuideBase & {
	status: 'ready';
	drawingSources: readonly Source[];
	drawingSourcesNote?: string;
	technicalSources: readonly Source[];
	model: () => Promise<GuideModel>;
};

export type Guide = (GuideBase & { status: 'soon' }) | ReadyGuide;

export const GROUPS: readonly Group[] = [
	{ id: 'forms', title: 'Forms', pastel: '--tint-forms' },
	{ id: 'colour', title: 'Light and colour', pastel: '--tint-colour' },
	{ id: 'face', title: 'Face', pastel: '--tint-face' },
	{ id: 'body', title: 'Body', pastel: '--tint-body' },
	{ id: 'beyond', title: 'Beyond', pastel: '--tint-beyond' }
];

export const GUIDES: readonly Guide[] = [
	{
		id: 'perspective',
		group: 'forms',
		title: 'Perspective',
		blurb: 'Vanishing points, turned and tilted boxes, spacing',
		status: 'soon'
	},
	{
		id: 'organic-forms',
		group: 'forms',
		title: 'Organic forms',
		blurb: 'Contour lines, worms, leaves, flowers, mushrooms',
		status: 'soon'
	},
	{
		id: 'clothing-folds',
		group: 'forms',
		title: 'Clothing folds',
		blurb: 'Pipe, drop, diaper, zigzag, spiral and half-lock folds',
		status: 'soon'
	},
	{
		id: 'hair',
		group: 'forms',
		title: 'Hair',
		blurb: 'Ribbons, locks, hairline and flow, big shapes',
		status: 'soon'
	},
	{
		id: 'light-and-shadow',
		group: 'colour',
		title: 'Light and shadow',
		blurb: 'Sphere, box and cylinder',
		status: 'soon'
	},
	{
		id: 'colour',
		group: 'colour',
		title: 'Colour',
		blurb: 'Hue, saturation, value, warm light and cool shadow, limited palettes',
		status: 'soon'
	},
	{
		id: 'composition',
		group: 'colour',
		title: 'Composition',
		blurb: 'Thumbnails, focal point, value groups, leading lines',
		status: 'soon'
	},
	{
		id: 'head',
		group: 'face',
		title: 'Head',
		blurb: 'Construct the head step by step',
		status: 'ready',
		drawingSources: [
			{
				author: 'Andrew Loomis',
				title: 'Drawing the Head and Hands',
				url: 'https://archive.org/details/andrew-loomis-drawing-the-head-hands'
			},
			{
				author: 'Proko',
				title: 'How to Draw the Head from Any Angle',
				url: 'https://proko.com/course-lesson/how-to-draw-the-head-from-any-angle'
			},
			{
				author: 'Fine Art Tutorials',
				title: 'Loomis Method',
				url: 'https://finearttutorials.com/guide/loomis-method/'
			},
			{
				author: 'Proko',
				title: 'How to Draw a Nose',
				url: 'https://www.proko.com/course-lesson/how-to-draw-a-nose-anatomy-and-structure/notes'
			},
			{
				author: 'Proko',
				title: 'How to Draw Lips',
				url: 'https://www.proko.com/course-lesson/how-to-draw-lips-anatomy-and-structure/notes'
			},
			{
				author: 'Proko',
				title: 'How to Draw Ears',
				url: 'https://www.proko.com/course-lesson/how-to-draw-ears-anatomy-and-structure/notes'
			},
			{
				author: 'Tuts+',
				title: 'Basics of the Face',
				url: 'https://design.tutsplus.com/tutorials/human-anatomy-fundamentals-basics-of-the-face--cms-20417'
			},
			{
				author: 'RapidFireArt',
				title: 'How to Draw a Pair of Realistic Eyes',
				url: 'https://rapidfireart.com/2017/09/08/'
			},
			{
				author: 'Wacom',
				title: 'How to draw a nose step by step',
				url: 'https://wacom.com/en-kr/discover/draw/how-to-draw-a-nose'
			},
			{
				author: 'Wacom',
				title: 'How to draw a mouth step by step',
				url: 'https://wacom.com/en-br/discover/draw/how-to-draw-a-mouth'
			},
			{
				author: 'Paul Richer',
				title: 'Artistic Anatomy, translated by Robert Beverly Hale',
				url: 'https://www.penguinrandomhouse.com/books/isbn/9780823002979'
			},
			{
				author: 'George Bridgman',
				title: 'Constructive Anatomy',
				url: 'https://archive.org/details/george-bridgman-constructive-anatomy'
			},
			{
				author: 'Proko',
				title: 'How to Draw Neck Muscles, Anatomy and Motion',
				url: 'https://www.proko.com/course-lesson/how-to-draw-neck-muscles-anatomy-and-motion'
			},
			{
				author: 'Proko',
				title: 'How to Draw Neck Muscles, Form',
				url: 'https://www.proko.com/course-lesson/how-to-draw-neck-muscles-form'
			},
			{
				author: 'Life Drawing Academy',
				title: 'How to Draw Neck and Shoulders',
				url: 'https://lifedrawing.academy/drawing-lessons/how-to-draw-neck-and-shoulders'
			},
			{
				author: 'Drawabox',
				title: 'Lesson 2: Contour Lines, Texture and Construction',
				url: 'https://drawabox.com/lesson/2'
			},
			{
				author: 'Proko',
				title: 'How to Draw Cross Contour on 3D Forms',
				url: 'https://www.proko.com/course-lesson/how-to-draw-cross-contour-on-3d-forms/notes'
			},
			{
				author: 'The Virtual Instructor',
				title: 'Cross Contour Lines',
				url: 'https://thevirtualinstructor.com/members/25-days-to-better-drawings-day-six-cross-contour-lines'
			}
		],
		drawingSourcesNote:
			'The order of the Steps in the Neck Lesson is our own. We could read the last three sources, on cross contours, only in part.',
		technicalSources: [
			{
				author: 'MakeHuman',
				title: '3D base mesh (CC0). Our torso is made from it, and we compare our head with it',
				url: 'https://github.com/makehumancommunity/makehuman'
			},
			{
				author: 'Hamamoto and others',
				title: 'Identifying Ideal Brow Vector Position (summary only)',
				url: 'https://thieme-connect.de/products/ejournals/html/10.1055/s-0033-1333841'
			},
			{
				author: 'Gray’s Anatomy, 1918',
				title: 'The back of the ear',
				url: 'https://commons.wikimedia.org/wiki/File:Gray905.png'
			},
			{
				author: 'Gray’s Anatomy, 1918',
				title: 'The bones, muscles and veins of the neck',
				url: 'https://archive.org/details/anatomy-of-the-human-body-by-henry-gray-1918'
			},
			{
				author: 'ANSUR II',
				title: 'Body measurements of the US Army',
				url: 'https://www.openlab.psu.edu/ansur2/'
			},
			{
				author: 'Kesterke and others',
				title: '3D Facial Norms',
				url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4841054/'
			},
			{
				author: 'Zhuang and others',
				title: 'Facial Anthropometric Differences',
				url: 'https://stacks.cdc.gov/view/cdc/187926'
			},
			{
				author: 'Sella Tunis and others',
				title: 'Variation in Chin and Mandibular Symphysis Size and Shape',
				url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7345472/'
			},
			{
				author: 'Gao and others',
				title: 'Racial and sexual differences of eyebrow and eyelid morphology',
				url: 'https://qims.amegroups.org/article/view/132908/html'
			}
		],
		model: async () => (await import('#lib/guides/head/model.ts')).HEAD_MODEL
	},
	{
		id: 'eyes',
		group: 'face',
		title: 'Eyes',
		blurb: 'Build an eye step by step: ball, lids, lashes',
		status: 'soon'
	},
	{
		id: 'nose',
		group: 'face',
		title: 'Nose',
		blurb: 'Block form, ball and wings, how it changes with the head angle',
		status: 'soon'
	},
	{
		id: 'ears',
		group: 'face',
		title: 'Ears',
		blurb: 'Placement, rim, inner ridge and bowl, step by step',
		status: 'soon'
	},
	{
		id: 'mouth',
		group: 'face',
		title: 'Mouth',
		blurb: 'Lips on the tooth cylinder, expressions, step by step',
		status: 'soon'
	},
	{
		id: 'torso',
		group: 'body',
		title: 'Torso',
		blurb: 'Neck, shoulders and perspective',
		status: 'soon'
	},
	{
		id: 'body',
		group: 'body',
		title: 'Body',
		blurb: 'Poses, muscles and gesture practice',
		status: 'soon'
	},
	{ id: 'hand', group: 'body', title: 'Hand', blurb: 'Poses and finger controls', status: 'soon' },
	{ id: 'foot', group: 'body', title: 'Foot', blurb: 'Wedge, arch and toes', status: 'soon' },
	{
		id: 'animals',
		group: 'beyond',
		title: 'Animals',
		blurb: 'Cartoon animals from a ball, a snout, ears and a body',
		status: 'soon'
	},
	{
		id: 'items',
		group: 'beyond',
		title: 'Items',
		blurb: 'Swords, chests and other things',
		status: 'soon'
	}
];

export const readyGuides = (list: readonly Guide[] = GUIDES) =>
	list.filter((guide): guide is ReadyGuide => guide.status === 'ready');

export const guidesInGroup = (group: GroupId, list: readonly Guide[] = GUIDES) =>
	list.filter((guide) => guide.group === group);

export const groupOf = (guide: Guide) => GROUPS.find((group) => group.id === guide.group)!;

export function neighbours(id: string, list: readonly Guide[] = GUIDES) {
	const ready = readyGuides(list);
	const index = ready.findIndex((guide) => guide.id === id);
	if (index === -1) return { previous: undefined, next: undefined };
	return { previous: ready[index - 1], next: ready[index + 1] };
}
