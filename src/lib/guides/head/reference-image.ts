import {
	FIT,
	flatScale,
	ROOM,
	slideOf,
	type Camera,
	type StageSize,
	type Shift
} from './projection.ts';

// The longer side of the image in R: the shorter side of the Stage at 100% zoom without the neck.
const LONGER_SIDE = (2 * FIT) / ROOM;

// Where the Reference image lies on the Stage, in pixels. Its scale is that of the flat view, because the length of
// R shrinks with a stronger lens and the outline of the ball does not.
export function imageOnStage(
	image: StageSize,
	camera: Camera,
	size: StageSize,
	zoom: number,
	shift: Shift
) {
	const scale = (flatScale(size, zoom) * LONGER_SIDE) / Math.max(image.width, image.height);
	const [width, height] = [image.width * scale, image.height * scale];
	const [right, down] = slideOf(shift, camera, size, zoom);
	return {
		left: (size.width - width) / 2 + right,
		top: (size.height - height) / 2 + down,
		width,
		height
	};
}
