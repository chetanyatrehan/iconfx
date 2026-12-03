// Runs an icon's animation with the Web Animations API (element.animate).
//
// Why not a stylesheet: the keyframes live in each icon's own module, so an
// app only ships the animations of the icons it imports, needs no CSS import,
// and works under a Content Security Policy that blocks inline styles.
// Only transform and opacity are animated, which browsers run off the main
// thread, so a busy page does not make the icons stutter.

export type IconKeyframe = {
  readonly offset: number;
  readonly easing: string;
  readonly transform?: string;
  readonly opacity?: number;
};

/** One icon's animation, as written by scripts/build-icons.mjs. */
export type IconAnimation = {
  readonly duration: number;
  /** Each part: its data-part name, its transform origin ("12px 2.5px") and its keyframes. */
  readonly parts: readonly (readonly [
    name: string,
    origin: string | null,
    keyframes: readonly IconKeyframe[],
  ])[];
};

/** Pause between two runs when an icon animates continuously, in milliseconds. */
export const LOOP_PAUSE = 1200;

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** True when the user asked the system for less motion. Always false outside a browser. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(REDUCED_MOTION).matches
  );
}

/**
 * Converts the icon's keyframes for one run. With `scale` below 1 the motion
 * is squeezed into the start of a longer run, and the rest of it is a pause.
 */
function toKeyframes(
  keyframes: readonly IconKeyframe[],
  origin: string | null,
  scale: number,
): Keyframe[] {
  const frames: Keyframe[] = keyframes.map((frame) => ({
    ...frame,
    offset: frame.offset * scale,
    // In SVG, transform-origin is measured in viewBox units, so "12px 2.5px"
    // is the same point of the icon at every rendered size.
    ...(origin === null ? {} : { transformOrigin: origin }),
  }));
  const last = frames[frames.length - 1];
  if (scale < 1 && last) frames.push({ ...last, offset: 1 });
  return frames;
}

/**
 * Starts the animation on every part inside `svg` and returns the running
 * animations, so they can be cancelled. Elements without `animate` (old
 * browsers, test environments) are skipped.
 */
export function playAnimation(svg: Element, animation: IconAnimation, loop: boolean): Animation[] {
  const total = loop ? animation.duration + LOOP_PAUSE : animation.duration;
  const running: Animation[] = [];
  for (const [name, origin, keyframes] of animation.parts) {
    const frames = toKeyframes(keyframes, origin, animation.duration / total);
    for (const element of svg.querySelectorAll(`[data-part="${name}"]`)) {
      if (typeof element.animate !== "function") continue;
      running.push(
        element.animate(frames, {
          duration: total,
          iterations: loop ? Number.POSITIVE_INFINITY : 1,
        }),
      );
    }
  }
  return running;
}
