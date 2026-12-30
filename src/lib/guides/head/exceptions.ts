export interface Exception {
	reason: string;
	// for each Step address, the findings of the check as it words them
	at: Readonly<Record<string, readonly string[]>>;
}

const EAR_PARTS = ['ear-ridge', 'ear-ridge-arm', 'ear-root', 'ear-flap'];

export const HIDDEN_LINES: readonly Exception[] = [
	{
		reason:
			'It runs through the inside of the head, from the places the caption names. The Stage draws it thinner and lighter through the form.',
		at: {
			'simple/radius-to-f': ['radius-to-f'],
			'simple/ear-to-ear-axis': ['ear-to-ear-axis'],
			'simple/eyes': ['eye-thirds'],
			'construction/radius-to-f': ['radius-to-f'],
			'construction/ear-to-ear-axis': ['ear-to-ear-axis'],
			'construction/jaw-far-side': ['jaw-corners'],
			'construction/corner-line': ['eye-chord'],
			'neck/shoulder-line': ['ear-r']
		}
	},
	{
		reason:
			'In the opening view it runs behind the neck, or under the muscle that the Step builds round it. The mark at its end shows.',
		at: {
			'neck/slope-start': ['trapezius-forward'],
			'neck/trapezius': ['trapezius-back']
		}
	},
	{
		reason: 'An edge of the wedge, which lies inside the rounded nose that this Step ends with.',
		at: { 'simple/nose': ['bridge', 'nose-side', 'wing-chord'] }
	},
	{
		reason: 'It lies on the far side of the head. The Step draws the same line on the near side.',
		at: {
			'simple/heights': ['slice-front-back', 'slice-up-down'],
			'simple/jaw': ['jaw-line'],
			'simple/jaw-side': ['jaw-low-line', 'jaw-turn-tone'],
			'simple/ears': ['ear', 'ear-rim', ...EAR_PARTS],
			'construction/side-slices': ['slice-front-back', 'slice-up-down'],
			'construction/jaw-far-side': ['jaw-line'],
			'construction/jaw-turn': ['jaw-low-line', 'jaw-turn-tone'],
			'construction/soft-side': ['soft-curve', 'soft-flat-ring'],
			'construction/cheekbone': ['cheek-under'],
			'construction/ears': ['ear', 'ear-rim'],
			'construction/ear-inside': EAR_PARTS,
			'neck/vein': ['vein-tube-major-1']
		}
	}
];

export const COVERED_LABELS: readonly Exception[] = [
	{
		reason:
			'At 1280 px wide the Lens drawer covers the end of "Nose base". The ruler has no free place for the label, and the learner can hide the drawer.',
		at: {
			'simple/heights': ['tick-nose lies under Where the eye is'],
			'construction/levels': ['tick-nose lies under Where the eye is']
		}
	}
];

export const exceptedAt = (list: readonly Exception[], address: string) =>
	list.flatMap(({ at }) => at[address] ?? []).sort();
