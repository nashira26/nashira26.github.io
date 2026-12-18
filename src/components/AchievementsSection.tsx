import React, { useMemo, useState } from "react";
import {
	AchievementsShelf,
	formatDateRange,
	InternalActionLink,
} from "../content";

interface AchievementsSectionProps {
	shelf: AchievementsShelf;
	onInternalNavigate?: (action: InternalActionLink) => void;
	/** How many certifications to show before "Show all". */
	initialCount?: number;
}

const linkClass =
	"text-[13.5px] font-medium text-[var(--accent)] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[4px]";

/** Awards (items with a badge) as featured cards; certifications as a compact list. */
export const AchievementsSection: React.FC<AchievementsSectionProps> = ({
	shelf,
	onInternalNavigate,
	initialCount = 3,
}) => {
	const [showAll, setShowAll] = useState(false);

	const sorted = useMemo(
		() =>
			[...shelf.items].sort(
				(a, b) => b.end.localeCompare(a.end) || b.start.localeCompare(a.start)
			),
		[shelf.items]
	);
	const featured = sorted.filter((it) => it.accentBadge);
	// Certifications keep the order they are written in content.ts.
	const certs = shelf.items.filter((it) => !it.accentBadge);
	const visibleCerts = showAll ? certs : certs.slice(0, initialCount);

	return (
		<section
			id={shelf.id}
			className="scroll-mt-20 border-t border-[var(--border)] py-9">
			<div className="flex items-center gap-3">
				<h2 className="section-title font-display text-[1.45rem] font-semibold tracking-tight text-[var(--text)]">
					{shelf.title}
				</h2>
			</div>
			{shelf.description && (
				<p className="mt-1.5 mb-5 text-[var(--text-muted)]">{shelf.description}</p>
			)}

			{/* Featured awards */}
			<div className="grid gap-3.5">
				{featured.map((item) => (
					<div
						key={item.id}
						className="flex items-center gap-4 rounded-[var(--radius-card)] border border-[var(--border)] border-l-[4px] border-l-[var(--pop)] bg-[var(--bg-alt)] p-4">
						<span className="w-14 h-14 shrink-0 rounded-[14px] bg-[var(--highlight-soft)] flex items-center justify-center text-[28px]" aria-hidden="true">
							{item.accentBadge}
						</span>
						<div className="min-w-0 flex-1">
							<p className="text-[12.5px] text-[var(--text-muted)]">
								{item.issuer} · {formatDateRange(item.start, item.end)}
							</p>
							<p className="mt-0.5 font-medium text-[16px] leading-[1.35] text-[var(--text)]">
								{item.title}
							</p>
							<div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
								{item.internalLink && (
									<a
										href={`#${item.internalLink.targetShelfId}-btn-${item.internalLink.targetItemId}`}
										onClick={(e) => {
											e.preventDefault();
											onInternalNavigate?.(item.internalLink!);
										}}
										className={linkClass}>
										{item.internalLink.label}
									</a>
								)}
								{item.href && (
									<a href={item.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
										About the hackathon ↗
									</a>
								)}
							</div>
						</div>
						{item.logo && (
							<img
								src={item.logo}
								alt=""
								aria-hidden="true"
								className="hidden sm:block w-12 h-12 object-contain rounded-[8px] shrink-0"
								onError={(e) => {
									e.currentTarget.style.display = "none";
								}}
							/>
						)}
					</div>
				))}
			</div>

			{/* Certifications */}
			{certs.length > 0 && (
				<div className="mt-5">
					<p className="text-[14px] font-medium text-[var(--accent)] mb-2">
						Certifications and courses
					</p>
					<ul className="rounded-[var(--radius-card)] border border-[var(--border)] divide-y divide-[var(--border)] overflow-hidden">
						{visibleCerts.map((item) => (
							<li
								key={item.id}
								className="flex items-start sm:items-center justify-between gap-3 px-4 py-3 bg-[var(--bg)]">
								<span className="min-w-0">
									{item.href ? (
										<a
											href={item.href}
											target="_blank"
											rel="noopener noreferrer"
											className="font-medium text-[15px] text-[var(--text)] hover:text-[var(--accent)] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[4px]">
											{item.title}
										</a>
									) : (
										<span className="font-medium text-[15px] text-[var(--text)]">
											{item.title}
										</span>
									)}
									<span className="block text-[13.5px] text-[var(--text-muted)]">
										{item.issuer}
										{item.links?.map((l) => (
											<a
												key={l.href}
												href={l.href}
												target="_blank"
												rel="noopener noreferrer"
												className="ml-2.5 text-[var(--accent)] hover:underline underline-offset-4">
												{l.label} ↗
											</a>
										))}
									</span>
								</span>
								<span className="shrink-0 text-[13px] text-[var(--text-muted)] tabular-nums whitespace-nowrap">
									{formatDateRange(item.start, item.end)}
								</span>
							</li>
						))}
					</ul>
					{certs.length > initialCount && (
						<button
							type="button"
							aria-expanded={showAll}
							onClick={() => setShowAll((v) => !v)}
							className="mt-3 text-[14px] font-medium text-[var(--accent)] hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[4px]">
							{showAll ? "Show fewer" : `Show all ${certs.length}`}
						</button>
					)}
				</div>
			)}
		</section>
	);
};
