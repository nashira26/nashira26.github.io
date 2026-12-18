import React, { useEffect, useRef } from "react";
import {
	motion,
	useReducedMotion,
	useScroll,
	useTransform,
} from "motion/react";

/**
 * Ambient background for a section band (styles in the "Ambient background" part
 * of index.css). Place it as the first child of a `band ambient-band` element.
 *
 * Layers, back to front:
 * 1. Translucent forms: long, soft planes of light in the palette colours.
 * 2. Contour lines: thin elliptical arcs anchored to two corners. Small "signal"
 *    dots travel along some of the arcs.
 * (The mouse dot trail is a separate component, PointerTrail, used in every band.)
 *
 * Motion: every form and contour set wanders on its own (CSS). The forms and
 * the lines also lean toward the pointer at different depths and move at
 * different speeds while the section scrolls past, which gives a sense of depth.
 *
 * Hidden from assistive tech and ignores the pointer, so it never blocks
 * clicks. With prefers-reduced-motion everything holds still: no drift, no
 * travelling dots, no pointer or scroll movement.
 */

type Corner = "top-right" | "bottom-left";

/** Ring radii in viewBox units (0-100), spaced a little wider as they grow. */
const RADII = [20, 30, 40.5, 51.5, 63, 75];

/** Rings that carry a travelling dot: loop time and start offset, in seconds. */
const SIGNALS = [
	{ ring: 1, dur: 9, begin: -2 },
	{ ring: 3, dur: 13, begin: -7 },
	{ ring: 5, dur: 17, begin: -4 },
];

/** A full ellipse as a path, so a dot can travel around it. */
const ellipsePath = (cx: number, cy: number, rx: number, ry: number) =>
	`M ${cx - rx} ${cy} a ${rx} ${ry} 0 1 0 ${2 * rx} 0 a ${rx} ${ry} 0 1 0 ${-2 * rx} 0`;

/**
 * One corner's family of arcs. The ellipses are centred on the corner, so only a
 * quarter of each shows; `stretch` makes them oval, so their turning reads. A
 * signal dot is visible while it passes through that quarter.
 */
const ContourSet: React.FC<{
	corner: Corner;
	stretch: number;
	signals: boolean;
}> = ({ corner, stretch, signals }) => {
	const [cx, cy] = corner === "top-right" ? [100, 0] : [0, 100];
	return (
		<svg
			className={`ambient-contours ambient-drift ambient-contours--${corner}`}
			viewBox="0 0 100 100"
			fill="none"
			focusable="false">
			<g className="ambient-contours__set">
				<g className="ambient-contours__rings">
					{RADII.map((r, i) => (
						<ellipse
							key={r}
							cx={cx}
							cy={cy}
							rx={r * stretch}
							ry={r}
							stroke="currentColor"
							strokeWidth={1}
							vectorEffect="non-scaling-stroke"
							// Inner rings strongest, outer rings fade into the background
							strokeOpacity={1 - i / (RADII.length + 1)}
						/>
					))}
				</g>
				{signals &&
					SIGNALS.map((s) => {
						const r = RADII[s.ring];
						return (
							<g key={s.ring} className="ambient-signal">
								<circle className="ambient-signal__halo" r={2.2} />
								<circle className="ambient-signal__core" r={0.75} />
								<animateMotion
									dur={`${s.dur}s`}
									begin={`${s.begin}s`}
									repeatCount="indefinite"
									path={ellipsePath(cx, cy, r * stretch, r)}
								/>
							</g>
						);
					})}
			</g>
		</svg>
	);
};

export const AmbientBackground: React.FC<{ variant: "hero" | "projects" }> = ({
	variant,
}) => {
	const ref = useRef<HTMLDivElement>(null);
	const reduceMotion = useReducedMotion() ?? false;

	// Scroll depth: as the section passes through the viewport, the lines move
	// further than the forms, as if nearer.
	const { scrollYProgress } = useScroll({
		target: ref,
		offset: ["start end", "end start"],
	});
	const formsY = useTransform(scrollYProgress, [0, 1], [-40, 40]);
	const linesY = useTransform(scrollYProgress, [0, 1], [-90, 90]);

	// Pointer lean: writes the pointer position onto the band as CSS variables
	// --px/--py (-1 to 1). Mouse and trackpad only, at most once per frame.
	useEffect(() => {
		const band = ref.current?.parentElement;
		if (!band || reduceMotion) return;
		if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

		let frame = 0;
		let last: PointerEvent | null = null;
		const apply = () => {
			frame = 0;
			if (!last) return;
			const rect = band.getBoundingClientRect();
			const x = last.clientX - rect.left;
			const y = last.clientY - rect.top;
			band.style.setProperty("--px", ((x / rect.width) * 2 - 1).toFixed(3));
			band.style.setProperty("--py", ((y / rect.height) * 2 - 1).toFixed(3));
		};
		const onMove = (e: PointerEvent) => {
			last = e;
			if (!frame) frame = requestAnimationFrame(apply);
		};
		const onLeave = () => {
			last = null;
			band.style.setProperty("--px", "0");
			band.style.setProperty("--py", "0");
		};
		band.addEventListener("pointermove", onMove);
		band.addEventListener("pointerleave", onLeave);
		return () => {
			band.removeEventListener("pointermove", onMove);
			band.removeEventListener("pointerleave", onLeave);
			if (frame) cancelAnimationFrame(frame);
			onLeave();
		};
	}, [reduceMotion]);

	return (
		<div
			ref={ref}
			aria-hidden="true"
			className={`ambient ambient--${variant}`}>
			<motion.div
				className="ambient-layer ambient-layer--forms"
				style={reduceMotion ? undefined : { y: formsY }}>
				<span className="ambient-form ambient-drift ambient-form--sage" />
				<span className="ambient-form ambient-drift ambient-form--mist" />
				<span className="ambient-form ambient-drift ambient-form--sand" />
			</motion.div>
			<motion.div
				className="ambient-layer ambient-layer--lines"
				style={reduceMotion ? undefined : { y: linesY }}>
				<ContourSet corner="top-right" stretch={0.82} signals={!reduceMotion} />
				<ContourSet corner="bottom-left" stretch={1.22} signals={!reduceMotion} />
			</motion.div>
		</div>
	);
};
