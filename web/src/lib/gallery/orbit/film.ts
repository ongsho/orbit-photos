/** Small maths for the scroll film on the home page. */

/** How far `value` is through the stretch from `from` to `to`, clamped to 0..1. */
export const segment = (value: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

/** Smootherstep: starts and ends without a jolt. */
export const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);

export const blend = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** 0 at both ends and 1 half way: the height of a thrown path. */
export const arc = (x: number) => Math.sin(Math.PI * x);

/** The page's paper colour on its way to Orbit's sky in the active theme. */
export const mixColor = (night: number) =>
  `color-mix(in srgb, var(--orbit-sky) ${(night * 100).toFixed(1)}%, var(--paper-day))`;
