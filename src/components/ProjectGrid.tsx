import React, { useCallback, useEffect, useRef, useState } from "react";
import {
	AnimatePresence,
	MotionConfig,
	motion,
	type Variants,
} from "motion/react";
import { ExpandableShelf, ShelfCardItem, SITE_CONTENT } from "../content";
import { PixelIcon } from "./PixelIcons";
import { AurocChart } from "./AurocChart";

const FLIP_MS = 220;

/** Gentle ease-out shared by the card and dialog motion (no overshoot). */
const EASE_OUT = [0.25, 1, 0.5, 1] as const;

// Cards rise into place once, the first time their grid scrolls into view.
const gridVariants: Variants = {
	hidden: {},
	visible: { transition: { staggerChildren: 0.08 } },
};
const cardVariants: Variants = {
	hidden: { opacity: 0, y: 14 },
	visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } },
};
/** Spread on a card grid: plays the stagger once, when ~15% of it is visible. */
const gridReveal = {
	variants: gridVariants,
	initial: "hidden",
	whileInView: "visible",
	viewport: { once: true, amount: 0.15 },
} as const;

interface ProjectGridProps {
	shelf: ExpandableShelf;
	/** Controlled open project (lets other sections open a project card). */
	openItemId: string | null;
	onOpenItemChange: (id: string | null) => void;
}

const prefersReducedMotion = () =>
	typeof window !== "undefined" &&
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Muted looping card video. It loads only near the viewport and plays only while visible.
const CardVideo: React.FC<{ src: string; poster?: string }> = ({ src, poster }) => {
	const ref = useRef<HTMLVideoElement>(null);
	useEffect(() => {
		const video = ref.current;
		if (!video || typeof IntersectionObserver === "undefined") return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					if (!video.src) video.src = src;
					video.play().catch(() => {});
				} else {
					video.pause();
				}
			},
			{ rootMargin: "200px 0px" },
		);
		observer.observe(video);
		return () => observer.disconnect();
	}, [src]);
	return (
		<div className="h-[170px] sm:h-[200px] rounded-[12px] overflow-hidden border border-[var(--border)] bg-white">
			<video
				ref={ref}
				poster={poster}
				muted
				loop
				playsInline
				preload="none"
				aria-hidden="true"
				tabIndex={-1}
				className="w-full h-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.04] group-focus-visible:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:scale-100"
			/>
		</div>
	);
};

// Card thumbnail: the card-only image or the project's own image, or a tinted tile with its pixel icon.
const Thumb: React.FC<{ item: ShelfCardItem; tall?: boolean }> = ({
	item,
	tall = false,
}) => {
	const videoSrc = !tall ? item.cardVideo : undefined;
	if (videoSrc && !prefersReducedMotion()) {
		return <CardVideo src={videoSrc} poster={item.cardImage ?? item.media?.src} />;
	}
	const cardSrc = !tall ? item.cardImage : undefined;
	if (cardSrc) {
		return (
			<div className="h-[170px] sm:h-[200px] rounded-[12px] overflow-hidden border border-[var(--border)] bg-white">
				<img
					src={cardSrc}
					alt=""
					aria-hidden="true"
					loading="lazy"
					decoding="async"
					className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04] group-focus-visible:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:scale-100"
				/>
			</div>
		);
	}
	return item.media ? (
		<div
			className={`${
				tall ? "h-[220px] sm:h-[260px]" : "h-[170px] sm:h-[200px]"
			} rounded-[12px] overflow-hidden border border-[var(--border)] bg-white`}>
			<img
				src={item.media.src}
				alt={tall ? item.media.alt : ""}
				aria-hidden={tall ? undefined : true}
				loading="lazy"
				decoding="async"
				className={`w-full h-full ${
					tall
						? "object-contain"
						: "object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.04] group-focus-visible:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:scale-100"
				}`}
			/>
		</div>
	) : (
		<div
			className={`${
				tall ? "h-[120px]" : "h-[170px] sm:h-[200px]"
			} rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_14%,var(--bg))] flex items-center justify-center`}>
			<PixelIcon
				name={item.icon}
				className={
					tall
						? "w-12 h-12"
						: "w-10 h-10 transition-transform duration-300 ease-out group-hover:scale-[1.04] group-focus-visible:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:scale-100"
				}
			/>
		</div>
	);
};

const Tag: React.FC<{ children: React.ReactNode }> = ({ children }) => (
	<span className="rounded-full bg-[var(--secondary-soft)] text-[var(--secondary-text)] px-2.5 py-0.5 font-mono text-[11.5px] whitespace-nowrap">
		{children}
	</span>
);

const linkClass =
	"inline-flex items-center text-[14px] font-medium text-[var(--accent)] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[4px] whitespace-nowrap";

export const ProjectGrid: React.FC<ProjectGridProps> = ({
	shelf,
	openItemId,
	onOpenItemChange,
}) => {
	const [flippingId, setFlippingId] = useState<string | null>(null);
	const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
	const closeBtnRef = useRef<HTMLButtonElement | null>(null);
	const dialogRef = useRef<HTMLDivElement | null>(null);

	const moreItems = shelf.moreItems ?? [];
	const [showMore, setShowMore] = useState(false);

	const openItem =
		[...shelf.items, ...moreItems].find((it) => it.id === openItemId) ?? null;

	// Opening a collapsed project from elsewhere (e.g. Skills) expands the group,
	// so its card exists to take focus back when the pop-up closes.
	useEffect(() => {
		if (openItemId && moreItems.some((it) => it.id === openItemId)) {
			setShowMore(true);
		}
	}, [openItemId, moreItems]);

	const handleCardClick = (
		id: string,
		e: React.MouseEvent<HTMLButtonElement>
	) => {
		lastTriggerRef.current = e.currentTarget;
		if (prefersReducedMotion()) {
			onOpenItemChange(id);
			return;
		}
		setFlippingId(id);
		window.setTimeout(() => {
			setFlippingId(null);
			onOpenItemChange(id);
		}, FLIP_MS);
	};

	const close = useCallback(() => {
		onOpenItemChange(null);
	}, [onOpenItemChange]);

	// While the big card is open: lock page scroll, close on Escape, keep Tab inside, restore focus after.
	useEffect(() => {
		if (!openItem) return;
		const prevOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		closeBtnRef.current?.focus();

		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				close();
				return;
			}
			if (e.key === "Tab" && dialogRef.current) {
				const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
					'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
				);
				if (focusable.length === 0) return;
				const first = focusable[0];
				const last = focusable[focusable.length - 1];
				if (e.shiftKey && document.activeElement === first) {
					e.preventDefault();
					last.focus();
				} else if (!e.shiftKey && document.activeElement === last) {
					e.preventDefault();
					first.focus();
				}
			}
		};
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("keydown", onKey);
			document.body.style.overflow = prevOverflow;
			const trigger =
				lastTriggerRef.current ??
				document.getElementById(`${shelf.id}-btn-${openItem.id}`);
			trigger?.focus({ preventScroll: true });
		};
	}, [openItem, close, shelf.id]);

	const renderCard = (item: ShelfCardItem) => {
		const tags = (item.cardTags ?? item.tags ?? []).slice(0, 5);
		return (
			<motion.div
				key={item.id}
				variants={cardVariants}
				className="[perspective:1000px]">
				<button
					type="button"
					id={`${shelf.id}-btn-${item.id}`}
					aria-haspopup="dialog"
					onClick={(e) => handleCardClick(item.id, e)}
					style={{ transitionDuration: `${FLIP_MS}ms` }}
					className={`group w-full h-full text-left flex flex-col gap-2.5 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-alt)] p-3 shadow-[var(--shadow-card)] cursor-pointer transition-[transform,border-color] ease-out motion-reduce:transition-none hover:border-[var(--pop)] hover:-translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] scroll-mt-24 ${
						flippingId === item.id ? "[transform:rotateY(90deg)]" : ""
					}`}>
					{item.rightLabel && (
						<span className="self-start rounded-full bg-[var(--pop)] text-[var(--pop-fg)] px-2.5 py-1 text-[12.5px] font-semibold leading-none tracking-wide">
							{item.rightLabel}
						</span>
					)}
					<Thumb item={item} />
					<span className="flex items-start justify-between gap-2">
						<span className="font-medium text-[15px] leading-[1.3] text-[var(--text)] group-hover:text-[var(--accent)] transition-colors duration-250">
							{item.title}
						</span>
						{item.accentBadge && (
							<span
								className="shrink-0 text-[13px]"
								title={item.accentBadge}>
								{item.accentBadge.split(" ")[0]}
							</span>
						)}
					</span>
					{item.summary && (
						<span className="text-[13.5px] leading-[1.5] text-[var(--text-muted)]">
							{item.summary}
						</span>
					)}
					{tags.length > 0 && (
						<span className="mt-auto flex flex-wrap gap-1.5 pt-0.5">
							{tags.map((t) => (
								<Tag key={t}>{t}</Tag>
							))}
						</span>
					)}
				</button>
			</motion.div>
		);
	};

	return (
		// reducedMotion="user": with prefers-reduced-motion, cards and dialog only fade (no movement).
		<MotionConfig reducedMotion="user">
		<section
			id={shelf.id}
			className="scroll-mt-20 border-t border-[var(--border)] py-9">
			<div className="flex items-center gap-3">
				<h2 className="section-title font-display text-[1.45rem] font-semibold tracking-tight text-[var(--text)]">
					{shelf.title}
				</h2>
			</div>
			{shelf.description && (
				<p className="mt-1.5 mb-5 text-[var(--text-muted)]">
					{shelf.description}
				</p>
			)}

			<motion.div
				{...gridReveal}
				className="grid grid-cols-1 sm:grid-cols-2 gap-4">
				{shelf.items.map(renderCard)}
			</motion.div>

			{moreItems.length > 0 && (
				<div className="mt-6">
					<button
						type="button"
						aria-expanded={showMore}
						aria-controls={`${shelf.id}-more`}
						onClick={() => setShowMore((v) => !v)}
						className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-3.5 py-1.5 text-[14px] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
						<svg
							viewBox="0 0 16 16"
							fill="none"
							aria-hidden="true"
							className={`w-3.5 h-3.5 transition-transform duration-150 motion-reduce:transition-none ${
								showMore ? "rotate-90" : ""
							}`}>
							<path
								d="M6 4l4 4-4 4"
								stroke="currentColor"
								strokeWidth="1.6"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
						</svg>
						{shelf.moreLabel ?? "More"}
						<span className="text-[var(--text-muted)]">({moreItems.length})</span>
					</button>
					<motion.div
						{...gridReveal}
						id={`${shelf.id}-more`}
						hidden={!showMore}
						className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-4">
						{showMore && moreItems.map(renderCard)}
					</motion.div>
				</div>
			)}


			{shelf.footerLink && (
				<div className="mt-5">
					<a
						href={shelf.footerLink.href}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex items-center text-[14px] text-[var(--text-muted)] hover:text-[var(--accent)] hover:underline underline-offset-4 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[4px]">
						{shelf.footerLink.label}
					</a>
				</div>
			)}

			<AnimatePresence>
			{openItem && (
				<motion.div
					key="project-overlay"
					className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/45"
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					transition={{ duration: 0.25, ease: EASE_OUT }}
					onMouseDown={(e) => {
						if (e.target === e.currentTarget) close();
					}}>
					<motion.div
						ref={dialogRef}
						role="dialog"
						aria-modal="true"
						aria-labelledby="project-dialog-title"
						initial={{ opacity: 0, y: 16 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: 12 }}
						transition={{ duration: 0.3, ease: EASE_OUT }}
						className="relative w-full max-w-[720px] max-h-[90vh] overflow-y-auto rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--bg)] p-5 sm:p-7 [perspective:1000px]">
						<button
							ref={closeBtnRef}
							type="button"
							onClick={close}
							aria-label="Close project details"
							className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-alt)] border border-[var(--border)] bg-[var(--bg)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
							<svg
								viewBox="0 0 16 16"
								fill="none"
								aria-hidden="true"
								className="w-4 h-4">
								<path
									d="M4 4l8 8M12 4l-8 8"
									stroke="currentColor"
									strokeWidth="1.6"
									strokeLinecap="round"
								/>
							</svg>
						</button>

						<div className="pr-10 flex flex-wrap items-center gap-2">
							{openItem.rightLabel && (
								<span className="text-[13px] text-[var(--accent)]">
									{openItem.rightLabel}
								</span>
							)}
							{openItem.accentBadge && (
								<span className="text-[12.5px] text-[var(--highlight-text)] bg-[var(--highlight-soft)] px-2.5 py-0.5 rounded-full">
									{openItem.accentBadge}
								</span>
							)}
						</div>
						<h3
							id="project-dialog-title"
							className="mt-1 pr-10 font-display text-[1.6rem] font-semibold tracking-tight leading-[1.2] text-[var(--text)]">
							{openItem.title}
						</h3>

						<div className="mt-4">
							<Thumb item={openItem} tall />
							{openItem.media?.caption && (
								<p className="mt-1.5 text-[12.5px] text-[var(--text-muted)]">
									{openItem.media.caption.replace(
										/\s*\(click to enlarge\)/i,
										""
									)}
								</p>
							)}
						</div>

						{openItem.description && (
							<p className="mt-4 text-[15.5px] leading-[1.65] text-[var(--text)]">
								{openItem.description}
							</p>
						)}

						{openItem.keyResult && (
							<p className="mt-4 rounded-[12px] border-l-[3px] border-[var(--pop)] bg-[var(--pop-soft)] text-[var(--text)] px-3.5 py-2.5 text-[14px] font-medium leading-[1.5]">
								{openItem.keyResult}
							</p>
						)}

						{openItem.chart && (
							<div className="mt-4">
								<AurocChart data={openItem.chart} />
							</div>
						)}

						{openItem.note && (
							<p className="mt-3 text-[13px] leading-[1.55] text-[var(--text-muted)]">
								{openItem.note}
							</p>
						)}

						{openItem.tags && openItem.tags.length > 0 && (
							<div className="mt-5 flex flex-wrap gap-1.5">
								{openItem.tags.map((t) => (
									<Tag key={t}>{t}</Tag>
								))}
							</div>
						)}

						<div className="mt-5 pt-4 border-t border-[var(--border)] flex flex-wrap gap-x-5 gap-y-2">
							{openItem.href && (
								<a
									href={openItem.href}
									target="_blank"
									rel="noopener noreferrer"
									className={linkClass}>
									{openItem.linkLabel ?? SITE_CONTENT.ui.githubLinkText}
								</a>
							)}
							{openItem.demoHref && (
								<a
									href={openItem.demoHref}
									target="_blank"
									rel="noopener noreferrer"
									className={linkClass}>
									{openItem.demoLabel ?? openItem.demoHref}
								</a>
							)}
							{openItem.paperHref && (
								<a
									href={openItem.paperHref}
									target="_blank"
									rel="noopener noreferrer"
									className={linkClass}>
									{openItem.paperLabel ?? "Read the paper (PDF) ↗"}
								</a>
							)}
							{openItem.media && (
								<a
									href={openItem.media.src}
									target="_blank"
									rel="noopener noreferrer"
									className={linkClass}>
									Open image full size ↗
								</a>
							)}
						</div>
					</motion.div>
				</motion.div>
			)}
			</AnimatePresence>
		</section>
		</MotionConfig>
	);
};
