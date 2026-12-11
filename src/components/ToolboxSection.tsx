import React, { useMemo, useState } from "react";
import { PixelIconId, ShelfCardItem, ToolboxGroup } from "../content";
import { PixelIcon } from "./PixelIcons";

interface ToolboxSectionProps {
	id: string;
	title: string;
	icon: PixelIconId;
	description?: string;
	groups: readonly ToolboxGroup[];
	/** Manual links for tools that don't appear in any tag, keyed by tool name. */
	alsoUsedIn?: Readonly<Record<string, readonly string[]>>;
	projects: readonly ShelfCardItem[];
	experience: readonly ShelfCardItem[];
	onOpenProject: (id: string) => void;
	onGoToPath: () => void;
}

type Evidence = { id: string; title: string; icon: PixelIconId; kind: "project" | "work" };

const words = (s: string) =>
	s
		.toLowerCase()
		.replace(/[()&,]/g, " ")
		.split(/\s+/)
		.filter(Boolean);

const inner = (s: string) => /\(([^)]+)\)/.exec(s)?.[1] ?? null;
const outer = (s: string) => s.replace(/\([^)]*\)/g, "").trim();

const subset = (a: string[], b: string[]) =>
	a.length > 0 && a.every((w) => b.includes(w));

// A tool matches a tag when the tool's words are all in the tag, or the tag covers at least
// half of the tool's words (so "Gemini" matches "Gemini API" but "MongoDB" doesn't match
// "vector search (MongoDB Atlas)"). Whole words only.
function matches(tool: string, tag: string): boolean {
	const t = words(tag);
	const full = words(tool);
	if (subset(t, full) && t.length * 2 >= full.length) return true;
	return [tool, outer(tool), inner(tool)]
		.filter((f): f is string => Boolean(f && f.trim()))
		.some((f) => subset(words(f), t));
}

export const ToolboxSection: React.FC<ToolboxSectionProps> = ({
	id,
	title,
	icon,
	description,
	groups,
	alsoUsedIn = {},
	projects,
	experience,
	onOpenProject,
	onGoToPath,
}) => {
	const [activeGroup, setActiveGroup] = useState(0);
	const [activeTool, setActiveTool] = useState<string | null>(null);

	// Where each tool was used: matched from project and job tags, plus the manual list.
	const evidence = useMemo(() => {
		const sources: Evidence[] = [
			...projects.map((p) => ({ id: p.id, title: p.title, icon: p.icon, kind: "project" as const })),
			...experience.map((e) => ({ id: e.id, title: e.title.split(",")[0], icon: e.icon, kind: "work" as const })),
		];
		const tagsById = new Map<string, readonly string[]>([
			...projects.map((p) => [p.id, p.tags ?? []] as const),
			...experience.map((e) => [e.id, e.tags ?? []] as const),
		]);
		const map = new Map<string, Evidence[]>();
		groups.forEach((g) =>
			g.items.forEach((tool) => {
				const ids = new Set<string>(alsoUsedIn[tool] ?? []);
				tagsById.forEach((tags, sid) => {
					if (tags.some((tag) => matches(tool, tag))) ids.add(sid);
				});
				map.set(
					tool,
					sources.filter((s) => ids.has(s.id))
				);
			})
		);
		return map;
	}, [groups, alsoUsedIn, projects, experience]);

	const group = groups[activeGroup];
	const used = activeTool ? evidence.get(activeTool) ?? [] : [];

	return (
		<section
			id={id}
			className="scroll-mt-20 border-t border-[var(--border)] py-9">
			<div className="flex items-center gap-3">
				<PixelIcon name={icon} className="w-[28px] h-[28px] shrink-0" />
				<h2 className="font-display text-[1.45rem] font-semibold tracking-tight text-[var(--text)]">
					{title}
				</h2>
			</div>
			{description && (
				<p className="mt-1.5 mb-5 text-[var(--text-muted)]">{description}</p>
			)}

			{/* Group tabs */}
			<div role="tablist" aria-label="Tool groups" className="flex flex-wrap gap-2 mb-4">
				{groups.map((g, i) => {
					const selected = i === activeGroup;
					return (
						<button
							key={g.label}
							type="button"
							role="tab"
							id={`${id}-tab-${i}`}
							aria-selected={selected}
							aria-controls={`${id}-panel`}
							onClick={() => {
								setActiveGroup(i);
								setActiveTool(null);
							}}
							className={`rounded-full px-3.5 py-1.5 text-[14px] border cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
								selected
									? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
									: "bg-transparent text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
							}`}>
							{g.label}
						</button>
					);
				})}
			</div>

			<div
				id={`${id}-panel`}
				role="tabpanel"
				aria-labelledby={`${id}-tab-${activeGroup}`}
				className="rounded-[16px] border border-[var(--border)] bg-[var(--bg-alt)] p-4">
				<div className="flex flex-wrap gap-2">
					{group.items.map((tool) => {
						const ev = evidence.get(tool) ?? [];
						const hasEvidence = ev.length > 0;
						const selected = activeTool === tool;
						return hasEvidence ? (
							<button
								key={tool}
								type="button"
								aria-pressed={selected}
								onClick={() => setActiveTool(selected ? null : tool)}
								className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[14px] border cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
									selected
										? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
										: "border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:border-[var(--accent)]"
								}`}>
								{tool}
								<span className="text-[11.5px] text-[var(--text-muted)] tabular-nums">
									{ev.length}
								</span>
							</button>
						) : (
							<span
								key={tool}
								className="inline-flex items-center rounded-[10px] px-3 py-1.5 text-[14px] border border-[var(--border)] bg-[var(--bg)] text-[var(--text)]">
								{tool}
							</span>
						);
					})}
				</div>

				{/* Where the selected tool was used */}
				<div aria-live="polite" className="mt-4 pt-3.5 border-t border-[var(--border)] min-h-[44px]">
					{activeTool ? (
						<div className="flex flex-wrap items-center gap-2">
							<span className="text-[13.5px] text-[var(--text-muted)] mr-1">
								{activeTool} used in:
							</span>
							{used.map((u) => (
								<button
									key={u.id}
									type="button"
									onClick={() => (u.kind === "project" ? onOpenProject(u.id) : onGoToPath())}
									className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13.5px] bg-[var(--accent-soft)] text-[var(--accent)] hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
									<PixelIcon name={u.icon} className="w-4 h-4" />
									{u.title}
									{u.kind === "work" && (
										<span className="text-[11.5px] opacity-80">· work</span>
									)}
								</button>
							))}
						</div>
					) : (
						<p className="text-[13.5px] text-[var(--text-muted)]">
							Pick a tool with a number to see where I used it.
						</p>
					)}
				</div>
			</div>
		</section>
	);
};
