import { BALL_RADIUS } from './form/ball.ts';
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
export const LONGER_SIDE = (2 * FIT) / ROOM;

// where the middle of the image lies, in R from the middle of the ball, and how large it is, in percent
export type ImagePlace = Shift & { size: number };

const sidesInR = (image: StageSize, size: number) => {
	const scale = (LONGER_SIDE * size) / 100 / Math.max(image.width, image.height);
	return { width: image.width * scale, height: image.height * scale };
};

const towardsZero = (value: number, by: number) =>
	Math.sign(value) * Math.max(0, Math.abs(value) - by);

// the image goes no further than where its edge touches the ball, so it cannot be lost
export function keptOnBall(place: ImagePlace, image: StageSize): ImagePlace {
	const { width, height } = sidesInR(image, place.size);
	// from the ball to the nearest place of the image
	const [right, up] = [towardsZero(place.right, width / 2), towardsZero(place.up, height / 2)];
	const far = Math.hypot(right, up);
	if (far <= BALL_RADIUS) return place;
	const back = 1 - BALL_RADIUS / far;
	return { ...place, right: place.right - right * back, up: place.up - up * back };
}

// Where the Reference image lies on the Stage, in pixels. Its scale is that of the flat view, because the length of
// R shrinks with a stronger lens and the outline of the ball does not.
export function imageOnStage(
	image: StageSize,
	place: ImagePlace,
	camera: Camera,
	size: StageSize,
	zoom: number,
	shift: Shift
) {
	const scale = flatScale(size, zoom);
	const inR = sidesInR(image, place.size);
	const [width, height] = [inR.width * scale, inR.height * scale];
	const [right, down] = slideOf(shift, camera, size, zoom);
	return {
		left: (size.width - width) / 2 + right + place.right * scale,
		top: (size.height - height) / 2 + down - place.up * scale,
		width,
		height
	};
}
