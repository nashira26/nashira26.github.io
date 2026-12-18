import { useCallback } from "react";
import { useReducedMotion, type HTMLMotionProps } from "motion/react";

/** Seconds each element takes to settle. */
const DURATION = 0.5;
/** Seconds between consecutive steps. */
const STAGGER = 0.11;
/** Pixels an element rises from. Small, so it reads as a settle, not a slide. */
const RISE_PX = 10;
/** Gentle ease-out (no overshoot). */
const EASE = [0.25, 1, 0.5, 1] as const;

type RevealProps = Pick<
	HTMLMotionProps<"div">,
	"initial" | "animate" | "transition"
>;

interface RevealOptions {
	/** Also move up slightly while fading in. Default true. */
	rise?: boolean;
}

/**
 * Staggered, mount-only entrance for a group of elements. Spread the result on a
 * motion element: `<motion.p {...reveal(2)}>`. It runs once when the element mounts,
 * never on scroll. With prefers-reduced-motion it returns no props, so the
 * element renders in place without animating, matching the site's CSS rule.
 * Only opacity and transform change, so nothing shifts the layout.
 */
export function useEntranceReveal() {
	const reduceMotion = useReducedMotion();

	return useCallback(
		(step: number, { rise = true }: RevealOptions = {}): RevealProps => {
			if (reduceMotion) return {};
			return {
				initial: { opacity: 0, y: rise ? RISE_PX : 0 },
				animate: { opacity: 1, y: 0 },
				transition: { duration: DURATION, delay: step * STAGGER, ease: EASE },
			};
		},
		[reduceMotion]
	);
}
