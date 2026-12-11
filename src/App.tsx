import { useCallback, useEffect, useState } from "react";
import {
	AccentId,
	ExpandableShelf,
	InternalActionLink,
	SITE_CONTENT,
} from "./content";
import { TopBar } from "./components/TopBar";
// import { AboutSection } from "./components/AboutSection";
import { PixelIcon } from "./components/PixelIcons";
import { ShelfCardList } from "./components/ShelfCardList";
import { AchievementsSection } from "./components/AchievementsSection";
import { ToolboxSection } from "./components/ToolboxSection";
import { ProjectGrid } from "./components/ProjectGrid";
import { PathTimeline } from "./components/PathTimeline";
import { ContactDialog } from "./components/ContactDialog";

const THEME_STORAGE_KEY = "nashira-theme";
// The site uses one fixed accent colour (the picker is hidden).
const SITE_ACCENT: AccentId = "blue";

let hasLoggedConsoleGreeting = false;

// "Currently working on" items, shaped as a shelf so they reuse the shared card styling.
const { currentWork } = SITE_CONTENT.shelves;
const CURRENT_WORK_SHELF: ExpandableShelf = {
	id: currentWork.id,
	title: currentWork.title,
	icon: currentWork.icon,
	columns: 1,
	items: currentWork.items.map((item) => ({
		id: item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
		title: item.title,
		icon: currentWork.icon,
		rightLabel: item.status,
		description: item.description,
	})),
};

function getInitialTheme(): boolean {
	if (typeof window === "undefined") return false;
	try {
		const saved = localStorage.getItem(THEME_STORAGE_KEY);
		if (saved === "dark") return true;
		if (saved === "light") return false;
		return window.matchMedia("(prefers-color-scheme: dark)").matches;
	} catch {
		return false;
	}
}

export default function App() {
	const [isDark, setIsDark] = useState<boolean>(getInitialTheme);
	const accent = SITE_ACCENT;
	const [activeSection, setActiveSection] = useState<string>(
		SITE_CONTENT.nav[0].id
	);
	const [openProjectId, setOpenProjectId] = useState<string | null>(null);
	const [contactOpen, setContactOpen] = useState(false);
	const closeContact = useCallback(() => setContactOpen(false), []);

	// Styled browser console greeting on initial page load
	useEffect(() => {
		if (!hasLoggedConsoleGreeting) {
			hasLoggedConsoleGreeting = true;
			console.log(
				`%c${SITE_CONTENT.consoleGreeting}`,
				"color: #2A67A5; background: #F8F4E6; border: 1px solid #E5DCBD; border-radius: 6px; padding: 6px 10px; font-family: monospace; font-size: 13px; font-weight: 600;"
			);
		}
	}, []);

	// Sync dark mode class on <html>
	useEffect(() => {
		const root = document.documentElement;
		if (isDark) {
			root.classList.add("dark");
		} else {
			root.classList.remove("dark");
		}
	}, [isDark]);

	// Listen to OS color-scheme changes if user hasn't explicitly chosen a theme
	useEffect(() => {
		const mql = window.matchMedia("(prefers-color-scheme: dark)");
		const handleChange = (e: MediaQueryListEvent) => {
			try {
				if (!localStorage.getItem(THEME_STORAGE_KEY)) {
					setIsDark(e.matches);
				}
			} catch {
				setIsDark(e.matches);
			}
		};
		mql.addEventListener("change", handleChange);
		return () => mql.removeEventListener("change", handleChange);
	}, []);

	// Sync accent attribute on <html>
	useEffect(() => {
		document.documentElement.setAttribute("data-accent", accent);
	}, [accent]);

	// Track active section while scrolling (evaluated in DOM vertical order)
	useEffect(() => {
		const sectionIds = SITE_CONTENT.nav.map((item) => item.id);
		let ticking = false;

		const updateActiveOnScroll = () => {
			const elements = sectionIds
				.map((id) => document.getElementById(id))
				.filter((el): el is HTMLElement => el !== null)
				.sort((a, b) => a.offsetTop - b.offsetTop);

			if (elements.length === 0) {
				ticking = false;
				return;
			}

			const nearBottom =
				window.innerHeight + window.scrollY >=
				document.documentElement.scrollHeight - 40;

			if (nearBottom) {
				setActiveSection(elements[elements.length - 1].id);
				ticking = false;
				return;
			}

			const threshold = window.innerHeight * 0.32;
			let current = elements[0].id;

			for (const el of elements) {
				const rect = el.getBoundingClientRect();
				if (rect.top <= threshold) {
					current = el.id;
				}
			}

			setActiveSection(current);
			ticking = false;
		};

		const onScroll = () => {
			if (!ticking) {
				window.requestAnimationFrame(updateActiveOnScroll);
				ticking = true;
			}
		};

		updateActiveOnScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll, { passive: true });
		return () => {
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onScroll);
		};
	}, []);

	const handleToggleTheme = () => {
		setIsDark((prev) => {
			const next = !prev;
			try {
				localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
			} catch {
				// ignore storage errors
			}
			return next;
		});
	};

	const handleInternalNavigate = (action: InternalActionLink) => {
		if (action.targetShelfId === "projects") {
			setOpenProjectId(action.targetItemId);
		}
		setActiveSection(action.targetShelfId);

		const targetEl =
			document.getElementById(
				`${action.targetShelfId}-btn-${action.targetItemId}`
			) ?? document.getElementById(action.targetShelfId);

		if (targetEl) {
			const prefersReducedMotion = window.matchMedia(
				"(prefers-reduced-motion: reduce)"
			).matches;
			targetEl.scrollIntoView({
				behavior: prefersReducedMotion ? "auto" : "smooth",
				block: "start",
			});
		}
	};

	const { hero, shelves, footer } = SITE_CONTENT;

	return (
		<div
			id="top"
			className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)] transition-colors duration-150">
			<TopBar
				activeSection={activeSection}
				onSelectSection={setActiveSection}
				isDark={isDark}
				onToggleTheme={handleToggleTheme}
			/>

			<div className="flex-1 min-w-0">
				<main className="w-full pb-8 desk:pb-12">
					{/* 01 Hero: light and editorial */}
					<div className="band">
					<div className="band-inner">
					<header className="pt-12 pb-14 desk:pt-20 desk:pb-20">
						<p className="font-mono text-[14px] text-[var(--text-muted)]">
							{hero.greeting}
						</p>

						<h1 className="mt-2 font-display text-[2.75rem] sm:text-[3.75rem] desk:text-[4.5rem] font-bold tracking-[-0.03em] text-[var(--text)] leading-[1.02]">
							<span className="name-highlight">{hero.name}</span>
						</h1>

						<p className="mt-2 flex items-center gap-1.5 font-mono text-[13.5px] text-[var(--text-muted)]">
							<PixelIcon name="map-pin" className="w-3.5 h-3.5 shrink-0" />
							<span>{hero.location}</span>
						</p>

						<p className="mt-6 text-[1.1rem] sm:text-[1.2rem] leading-[1.6] max-w-[620px] text-[var(--text)]">
							{hero.intro}
						</p>

						<p className="mt-3.5 inline-flex items-center gap-2 text-[14px] text-[var(--text-muted)]">
							<span
								aria-hidden="true"
								className="w-2 h-2 rounded-full bg-[var(--pop)] availability-dot shrink-0"
							/>
							<span>{hero.availability}</span>
						</p>

						<div className="mt-5 flex flex-wrap items-center gap-3">
							<button
								type="button"
								aria-haspopup="dialog"
								onClick={() => setContactOpen(true)}
								className="inline-flex items-center justify-center rounded-[8px] cursor-pointer bg-[var(--pop)] text-[var(--pop-fg)] font-medium text-[15px] px-4 py-2 transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap">
								{hero.primaryCta.label}
							</button>

							<a
								href={hero.secondaryCta.href}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center justify-center rounded-[8px] border border-[var(--border)] bg-transparent text-[var(--text)] font-medium text-[15px] px-4 py-2 transition-colors duration-150 hover:bg-[var(--pop-soft)] hover:border-[var(--pop)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap">
								{hero.secondaryCta.label}
							</a>
						</div>
					</header>
					</div>
					</div>

					{/* 02 Background: soft sage band */}
					<div className="band band-soft">
					<div className="band-inner">
					{/* My path: experience (left) and education (right) on one timeline */}
					<PathTimeline
						id="path"
						title="Background"
						icon="shelf-experience"
						// description="Where I've worked and studied."
						experience={shelves.experience}
						education={shelves.education}
						onInternalNavigate={handleInternalNavigate}
					/>
					</div>
					</div>

					{/* 03 Selected work: dark showcase */}
					<div className="band band-dark">
					<div className="band-inner">
					<ProjectGrid
						shelf={shelves.projects}
						openItemId={openProjectId}
						onOpenItemChange={setOpenProjectId}
					/>
					</div>
					</div>

					{/* 04 Skills, current work and achievements: light */}
					<div className="band">
					<div className="band-inner">

					{/* Toolbox: tabs by group; each tool shows where it was used */}
					<ToolboxSection
						id={shelves.toolbox.id}
						title={shelves.toolbox.title}
						icon={shelves.toolbox.icon}
						description={shelves.toolbox.description}
						groups={shelves.toolbox.groups}
						alsoUsedIn={shelves.toolbox.alsoUsedIn}
						projects={shelves.projects.items}
						experience={shelves.experience.items}
						onOpenProject={setOpenProjectId}
						onGoToPath={() =>
							document.getElementById("path")?.scrollIntoView({
								behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
									.matches
									? "auto"
									: "smooth",
							})
						}
					/>

					{/* Currently working on (descriptions always visible) */}
					<ShelfCardList
						shelf={CURRENT_WORK_SHELF}
						updatedLabel={`Updated ${currentWork.lastUpdated}`}
						hideItemIcons
						alwaysOpen
					/>

					{/* 3. Achievements shelf */}
					<AchievementsSection
						shelf={shelves.achievements}
						onInternalNavigate={handleInternalNavigate}
					/>

					{/* About me: hidden for now. Uncomment (and its import and nav entry) to show it again.
					<AboutSection
						id={shelves.journey.id}
						title={shelves.journey.title}
						icon={shelves.journey.icon}
						paragraphs={shelves.journey.paragraphs}
						facts={shelves.journey.facts}
					/>
					*/}

					</div>
					</div>

					{/* 05 Off the clock: soft sage band */}
					<div className="band band-soft">
					<div className="band-inner">
					<ShelfCardList shelf={shelves.offTheClock} />
					</div>
					</div>

					<div className="band">
					<div className="band-inner">

					{/* Footer */}
					<footer className="mt-4 pt-6 border-t-2 border-[var(--pop-soft)] text-[14px] text-[var(--text-muted)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
						<p>{footer.text}</p>
						<div className="flex items-center gap-3 shrink-0">
							{footer.links.map((link) => (
								<a
									key={link.label}
									href={link.href}
									target="_blank"
									rel="noopener noreferrer"
									aria-label={link.label}
									title={link.label}
									className="p-1 rounded-[6px] text-[var(--text-muted)] opacity-75 hover:opacity-100 hover:bg-[var(--pop-soft)] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
									<PixelIcon name={link.icon} className="w-4 h-4" />
								</a>
							))}
						</div>
					</footer>
					</div>
					</div>
				</main>
				<ContactDialog open={contactOpen} onClose={closeContact} />
			</div>
		</div>
	);
}
