import React, { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

/** Most dots in the trail at once. */
const MAX_DOTS = 48;
/** Distance between neighbouring dots along the path, in px. */
const GAP = 7;
/** How long a point of the path lingers before the trail retracts past it, in ms. */
const LIFE = 700;
/**
 * How far the trail lags behind the pointer: the time, in ms, for the trail's
 * head to cover about two thirds of the remaining distance. Larger is lazier.
 */
const LAG = 140;

type Point = { x: number; y: number; t: number };

/**
 * Turns the sampled path into a smooth curve: each sample becomes the control
 * point of a quadratic curve between the midpoints of its neighbours, sampled
 * every few px, so the trail bends in curves rather than corners.
 */
function smooth(points: Point[]): Point[] {
	if (points.length < 3) return points;
	const mid = (a: Point, b: Point): Point => ({
		x: (a.x + b.x) / 2,
		y: (a.y + b.y) / 2,
		t: (a.t + b.t) / 2,
	});
	const out: Point[] = [points[0]];
	for (let k = 1; k < points.length - 1; k++) {
		const p0 = mid(points[k - 1], points[k]);
		const c = points[k];
		const p1 = mid(points[k], points[k + 1]);
		const steps = Math.max(
			1,
			Math.ceil(Math.hypot(p1.x - p0.x, p1.y - p0.y) / 3)
		);
		for (let s = k === 1 ? 0 : 1; s <= steps; s++) {
			const u = s / steps;
			const a = (1 - u) * (1 - u);
			const b = 2 * (1 - u) * u;
			const d = u * u;
			out.push({
				x: a * p0.x + b * c.x + d * p1.x,
				y: a * p0.y + b * c.y + d * p1.y,
				t: a * p0.t + b * c.t + d * p1.t,
			});
		}
	}
	out.push(points[points.length - 1]);
	return out;
}

/**
 * A trail of small dots that chases the mouse: its head eases toward the
 * pointer and lags a little behind it, so the dots follow the curved path the
 * pointer took and catch up when it stops. Strongest at the head, fading and
 * shrinking toward the tail.
 *
 * Place it as the first child of a section band that has `trail-band` (or
 * `ambient-band`). It sits behind the band's content, takes a soft tint of the
 * band's muted text colour (darker dots on light sections, lighter on dark
 * ones), and never blocks clicks. Mouse and trackpad only; off with
 * prefers-reduced-motion.
 *
 * Cheap by design: a fixed pool of dots moved with transforms, one listener on
 * its own band, and an animation frame loop that only runs while a trail shows.
 */
export const PointerTrail: React.FC = () => {
	const ref = useRef<HTMLDivElement>(null);
	const reduceMotion = useReducedMotion() ?? false;

	useEffect(() => {
		const layer = ref.current;
		const band = layer?.parentElement;
		if (!layer || !band || reduceMotion) return;
		if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

		const dots = Array.from({ length: MAX_DOTS }, () => {
			const dot = document.createElement("span");
			dot.className = "pointer-trail__dot";
			layer.appendChild(dot);
			return dot;
		});

		// Where the pointer is, and where the trail's head is (it chases the pointer)
		let target: { x: number; y: number } | null = null;
		const head = { x: 0, y: 0 };
		let points: Point[] = [];
		let frame = 0;
		let lastTime = 0;

		const draw = (now: number) => {
			frame = 0;
			const dt = lastTime ? Math.min(now - lastTime, 64) : 16;
			lastTime = now;

			// Ease the head toward the pointer (frame-rate independent) and record its path
			let moving = false;
			if (target) {
				const k = 1 - Math.exp(-dt / LAG);
				head.x += (target.x - head.x) * k;
				head.y += (target.y - head.y) * k;
				moving = Math.hypot(target.x - head.x, target.y - head.y) > 0.5;
				const prev = points[points.length - 1];
				if (!prev || Math.hypot(head.x - prev.x, head.y - prev.y) > 0.5) {
					points.push({ x: head.x, y: head.y, t: now });
				}
			}
			points = points.filter((p) => now - p.t < LIFE);
			const path = smooth(points);

			// Walk back from the head, placing a dot every GAP px of path
			let used = 0;
			let carry = 0; // path length still to cover before the next dot
			for (let k = path.length - 1; k > 0 && used < MAX_DOTS; k--) {
				const a = path[k];
				const b = path[k - 1];
				const len = Math.hypot(b.x - a.x, b.y - a.y);
				let along = carry;
				while (along <= len && used < MAX_DOTS) {
					const f = len === 0 ? 0 : along / len;
					const x = a.x + (b.x - a.x) * f;
					const y = a.y + (b.y - a.y) * f;
					const age = (now - (a.t + (b.t - a.t) * f)) / LIFE; // 0 new .. 1 gone
					const tail = used / MAX_DOTS; // 0 at the head .. 1 at the tail
					const dot = dots[used];
					dot.style.transform = `translate(${x}px, ${y}px) scale(${1 - tail * 0.6})`;
					dot.style.opacity = String(Math.max(0, (1 - age) * (1 - tail * 0.5)));
					used++;
					along += GAP;
				}
				carry = along - len;
			}
			for (let i = used; i < MAX_DOTS; i++) dots[i].style.opacity = "0";

			// Keep going while the head is still catching up or a trail is still fading
			if (moving || points.length > 1) {
				frame = requestAnimationFrame(draw);
			} else {
				lastTime = 0;
			}
		};

		const onMove = (e: PointerEvent) => {
			if (e.pointerType === "touch") return;
			const rect = band.getBoundingClientRect();
			const next = { x: e.clientX - rect.left, y: e.clientY - rect.top };
			// Entering the band, or after the trail has gone: start the head at the
			// pointer, so it doesn't streak across from where it last was
			if (!target || points.length === 0) {
				head.x = next.x;
				head.y = next.y;
			}
			target = next;
			if (!frame) frame = requestAnimationFrame(draw);
		};
		const onLeave = () => {
			target = null; // the head stops; the trail fades out where it is
		};

		band.addEventListener("pointermove", onMove);
		band.addEventListener("pointerleave", onLeave);
		return () => {
			band.removeEventListener("pointermove", onMove);
			band.removeEventListener("pointerleave", onLeave);
			if (frame) cancelAnimationFrame(frame);
			dots.forEach((d) => d.remove());
		};
	}, [reduceMotion]);

	return <div ref={ref} aria-hidden="true" className="pointer-trail" />;
};
