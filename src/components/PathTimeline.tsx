import React, { useEffect, useMemo, useRef, useState } from "react";
import {
	ExpandableShelf,
	formatDateRange,
	InternalActionLink,
	PixelIconId,
	ShelfCardItem,
	SITE_CONTENT,
} from "../content";

type Side = "work" | "study";
type Entry = ShelfCardItem & { side: Side };

interface PathTimelineProps {
	id: string;
	title: string;
	icon: PixelIconId;
	description?: string;
	experience: ExpandableShelf;
	education: ExpandableShelf;
	onInternalNavigate?: (action: InternalActionLink) => void;
}

const reducedMotion = () =>
	typeof window !== "undefined" &&
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const linkClass =
	"inline-flex items-center text-[13.5px] font-medium text-[var(--accent)] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[4px]";

const Logo: React.FC<{ src: string }> = ({ src }) => (
	<img
		src={src}
		alt=""
		aria-hidden="true"
		className="w-[30px] h-[30px] shrink-0 object-contain rounded-[5px]"
		onError={(e) => {
			e.currentTarget.style.visibility = "hidden";
		}}
	/>
);

export const PathTimeline: React.FC<PathTimelineProps> = ({
	id,
	title,
	icon,
	description,
	experience,
	education,
	onInternalNavigate,
}) => {
	const [openId, setOpenId] = useState<string | null>(null);
	const [progress, setProgress] = useState(0);
	const [seen, setSeen] = useState<Set<string>>(new Set());
	const lineRef = useRef<HTMLDivElement | null>(null);

	// Work and study on one line, newest first.
	const entries = useMemo<Entry[]>(() => {
		const all: Entry[] = [
			...experience.items.map((it) => ({ ...it, side: "work" as const })),
			...education.items.map((it) => ({ ...it, side: "study" as const })),
		];
		return all.sort((a, b) => (b.start ?? "").localeCompare(a.start ?? ""));
	}, [experience.items, education.items]);

	// The line fills as you scroll through the section; a glowing marker rides its tip.
	useEffect(() => {
		if (reducedMotion()) {
			setProgress(1);
			return;
		}
		let ticking = false;
		const update = () => {
			ticking = false;
			const el = lineRef.current;
			if (!el) return;
			const rect = el.getBoundingClientRect();
			const anchor = window.innerHeight * 0.6;
			const p = (anchor - rect.top) / Math.max(rect.height, 1);
			setProgress(Math.min(1, Math.max(0, p)));
		};
		const onScroll = () => {
			if (!ticking) {
				ticking = true;
				window.requestAnimationFrame(update);
			}
		};
		update();
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll, { passive: true });
		return () => {
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onScroll);
		};
	}, []);

	// Cards fade in once they scroll into view.
	useEffect(() => {
		if (reducedMotion() || typeof IntersectionObserver === "undefined") {
			setSeen(new Set(entries.map((e) => e.id)));
			return;
		}
		const obs = new IntersectionObserver(
			(items) => {
				items.forEach((item) => {
					if (item.isIntersecting) {
						const entryId = (item.target as HTMLElement).dataset.entry;
						if (entryId) {
							setSeen((prev) => new Set(prev).add(entryId));
							obs.unobserve(item.target);
						}
					}
				});
			},
			{ rootMargin: "0px 0px -12% 0px" }
		);
		document
			.querySelectorAll<HTMLElement>(`#${id} [data-entry]`)
			.forEach((el) => obs.observe(el));
		return () => obs.disconnect();
	}, [entries, id]);

	return (
		<section
			id={id}
			className="scroll-mt-20 border-t border-[var(--border)] py-9">
			<div className="flex items-center gap-3">
				<h2 className="section-title font-display text-[1.45rem] font-semibold tracking-tight text-[var(--text)]">
					{title}
				</h2>
			</div>
			{description && (
				<p className="mt-1.5 mb-6 text-[var(--text-muted)]">{description}</p>
			)}

			{/* Column headings (wider screens) */}
			<div className="hidden sm:grid grid-cols-[1fr_44px_1fr] mb-3">
				<p className="text-right">
					<span className="inline-block rounded-full bg-[var(--pop-soft)] px-3 py-0.5 font-mono text-[12.5px] font-medium uppercase tracking-[0.08em] text-[var(--text)]">
						{experience.title}
					</span>
				</p>
				<span />
				<p>
					<span className="inline-block rounded-full bg-[var(--pop-soft)] px-3 py-0.5 font-mono text-[12.5px] font-medium uppercase tracking-[0.08em] text-[var(--text)]">
						{education.title}
					</span>
				</p>
			</div>

			<div ref={lineRef} className="relative">
				{/* The line, its filled part, and the marker at the tip */}
				<div
					aria-hidden="true"
					className="absolute top-0 bottom-0 left-[15px] sm:left-1/2 w-[2px] -translate-x-1/2 bg-[var(--border)]"
				/>
				<div
					aria-hidden="true"
					className="absolute top-0 left-[15px] sm:left-1/2 w-[2px] -translate-x-1/2 bg-[var(--pop)]"
					style={{ height: `${progress * 100}%` }}
				/>
				<div
					aria-hidden="true"
					className="path-marker absolute left-[15px] sm:left-1/2 z-10 motion-reduce:hidden"
					style={{ top: `${progress * 100}%` }}
				/>

				<ol className="relative space-y-5 list-none p-0 m-0">
					{entries.map((entry) => {
						const isWork = entry.side === "work";
						const isOpen = openId === entry.id;
						const panelId = `${id}-panel-${entry.id}`;
						const btnId = `${id}-btn-${entry.id}`;
						const visible = seen.has(entry.id);
						return (
							<li
								key={entry.id}
								data-entry={entry.id}
								className="grid grid-cols-[32px_1fr] sm:grid-cols-[1fr_44px_1fr] items-start">
								{/* Dot */}
								<div className="col-start-1 row-start-1 sm:col-start-2 flex justify-center pt-[18px]">
									<span
										className={`w-3.5 h-3.5 rounded-full border-[3px] border-[var(--bg)] transition-colors duration-300 ${
											visible ? "bg-[var(--pop)]" : "bg-[var(--border)]"
										}`}
									/>
								</div>

								{/* Card */}
								<div
									className={`col-start-2 row-start-1 ${
										isWork ? "sm:col-start-1" : "sm:col-start-3"
									} transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${
										visible
											? "opacity-100 translate-y-0"
											: "opacity-0 translate-y-3"
									}`}>
									<div
										className={`rounded-[16px] border bg-[var(--bg-alt)] transition-colors duration-150 ${
											isOpen
												? "border-[var(--pop)]"
												: "border-[var(--border)] hover:border-[var(--pop)]"
										}`}>
										<button
											type="button"
											id={btnId}
											aria-expanded={isOpen}
											aria-controls={panelId}
											onClick={() => setOpenId(isOpen ? null : entry.id)}
											className={`group w-full text-left p-3.5 cursor-pointer rounded-[16px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
												isWork ? "sm:text-right" : ""
											}`}>
											<span
												className={`flex items-start gap-3 ${
													isWork ? "sm:flex-row-reverse" : ""
												}`}>
												{entry.logo && <Logo src={entry.logo} />}
												<span className="min-w-0 flex-1">
													<span className="block text-[12.5px] text-[var(--text-muted)]">
														<span className="sm:hidden text-[var(--accent)]">
															{isWork ? "Work · " : "Study · "}
														</span>
														{entry.start && entry.end
															? formatDateRange(entry.start, entry.end)
															: entry.rightLabel}
													</span>
													<span className="block mt-0.5 font-medium text-[15px] leading-[1.35] text-[var(--text)] group-hover:text-[var(--accent)] transition-colors duration-150">
														{entry.title}
													</span>
													{entry.affiliation && (
														<span className="block mt-0.5 text-[13px] text-[var(--text-muted)]">
															{entry.affiliation.title}
														</span>
													)}
													{entry.summary && (
														<span className="block mt-1.5 text-[13.5px] leading-[1.5] text-[var(--text-muted)]">
															{entry.summary}
														</span>
													)}
													{entry.accentBadge && (
														<span className="inline-block mt-2 text-[12px] text-[var(--highlight-text)] bg-[var(--highlight-soft)] px-2.5 py-0.5 rounded-full">
															{entry.accentBadge}
														</span>
													)}
												</span>
											</span>
										</button>

										{/* Details */}
										<div
											id={panelId}
											role="region"
											aria-labelledby={btnId}
											aria-hidden={!isOpen}
											className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
												isOpen
													? "grid-rows-[1fr] opacity-100"
													: "grid-rows-[0fr] opacity-0"
											}`}>
											<div className="overflow-hidden">
												<div className="px-3.5 pb-3.5 space-y-3 text-left">
													{entry.description && (
														<p className="text-[14.5px] leading-[1.6] text-[var(--text)]">
															{entry.description}
														</p>
													)}
													{entry.keyResult && (
														<p className="text-[14px] font-medium text-[var(--accent)]">
															{entry.keyResult}
														</p>
													)}
													{entry.labeledTags && (
														<div>
															<p className="text-[12.5px] text-[var(--text-muted)] mb-1.5">
																{entry.labeledTags.label}
															</p>
															<div className="flex flex-wrap gap-1.5">
																{entry.labeledTags.items.map((t) => (
																	<span
																		key={t}
																		className="rounded-full bg-[var(--secondary-soft)] text-[var(--secondary-text)] px-2.5 py-0.5 font-mono text-[11.5px]">
																		{t}
																	</span>
																))}
															</div>
														</div>
													)}
													{entry.tags && entry.tags.length > 0 && (
														<div className="flex flex-wrap gap-1.5">
															{entry.tags.map((t) => (
																<span
																	key={t}
																	className="rounded-full bg-[var(--secondary-soft)] text-[var(--secondary-text)] px-2.5 py-0.5 font-mono text-[11.5px]">
																	{t}
																</span>
															))}
														</div>
													)}
													{entry.publication && (
														<div className="pt-2.5 border-t border-[var(--border)]">
															<p className="text-[12.5px] text-[var(--text-muted)]">
																{entry.publication.heading}
															</p>
															<p className="mt-1 text-[14px] font-medium leading-[1.45] text-[var(--text)]">
																{entry.publication.title}
															</p>
															<p className="text-[13px] text-[var(--text-muted)]">
																{entry.publication.venue}
															</p>
															<a
																href={entry.publication.href}
																target="_blank"
																rel="noopener noreferrer"
																tabIndex={isOpen ? 0 : -1}
																className={`${linkClass} mt-1`}>
																{entry.publication.linkLabel}
															</a>
														</div>
													)}
													{(entry.href || entry.internalLink) && (
														<div className="flex flex-wrap gap-x-4 gap-y-1.5">
															{entry.href && (
																<a
																	href={entry.href}
																	target="_blank"
																	rel="noopener noreferrer"
																	tabIndex={isOpen ? 0 : -1}
																	className={linkClass}>
																	{entry.linkLabel ?? SITE_CONTENT.ui.githubLinkText}
																</a>
															)}
															{entry.internalLink && (
																<a
																	href={`#${entry.internalLink.targetShelfId}-btn-${entry.internalLink.targetItemId}`}
																	tabIndex={isOpen ? 0 : -1}
																	onClick={(e) => {
																		e.preventDefault();
																		onInternalNavigate?.(entry.internalLink!);
																	}}
																	className={linkClass}>
																	{entry.internalLink.label}
																</a>
															)}
														</div>
													)}
												</div>
											</div>
										</div>
									</div>
								</div>
							</li>
						);
					})}
				</ol>
			</div>
		</section>
	);
};
