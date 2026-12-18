import React, { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { SITE_CONTENT } from "../content";

/** Gentle ease-out shared by the nav motion (no overshoot). */
const EASE_OUT = [0.25, 1, 0.5, 1] as const;

interface TopBarProps {
	activeSection: string;
	onSelectSection: (id: string) => void;
	isDark: boolean;
	onToggleTheme: () => void;
	/** True once the page has scrolled away from the very top. */
	scrolled: boolean;
}

const iconBtn =
	"w-11 h-11 rounded-[12px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg-alt)] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";

/** Sticky bar across the top: name, section links, social icons and theme toggle. */
export const TopBar: React.FC<TopBarProps> = ({
	activeSection,
	onSelectSection,
	isDark,
	onToggleTheme,
	scrolled,
}) => {
	const [menuOpen, setMenuOpen] = useState(false);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") setMenuOpen(false);
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, []);

	const themeButton = (
		<button
			type="button"
			onClick={onToggleTheme}
			aria-label={
				isDark
					? SITE_CONTENT.ui.themeToggleLightLabel
					: SITE_CONTENT.ui.themeToggleDarkLabel
			}
			className={iconBtn}>
			{/* Icons cross-fade with a small turn; both share one fixed box, so nothing shifts */}
			<span aria-hidden="true" className="relative w-[22px] h-[22px]">
				<AnimatePresence initial={false}>
					<motion.svg
						key={isDark ? "sun" : "moon"}
						viewBox="0 0 16 16"
						fill="none"
						className="absolute inset-0 w-[22px] h-[22px]"
						initial={{ opacity: 0, rotate: -40 }}
						animate={{ opacity: 1, rotate: 0 }}
						exit={{ opacity: 0, rotate: 40 }}
						transition={{ duration: 0.22, ease: EASE_OUT }}>
						{isDark ? (
							<>
								<circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.5" />
								<path
									d="M8 1.5V3M8 13V14.5M1.5 8H3M13 8H14.5M3.4 3.4L4.5 4.5M11.5 11.5L12.6 12.6M12.6 3.4L11.5 4.5M4.5 11.5L3.4 12.6"
									stroke="currentColor"
									strokeWidth="1.5"
									strokeLinecap="round"
								/>
							</>
						) : (
							<path
								d="M13.2 9.8A5.5 5.5 0 0 1 6.2 2.8a5.5 5.5 0 1 0 7 7Z"
								stroke="currentColor"
								strokeWidth="1.5"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
						)}
					</motion.svg>
				</AnimatePresence>
			</span>
		</button>
	);

	// `group` names the sliding pill: each nav (wide bar, narrow menu) has its own.
	const link = (
		id: string,
		label: string,
		group: "bar" | "menu",
		onClick?: () => void,
		block = false
	) => {
		const active = activeSection === id;
		return (
			<a
				key={id}
				href={`#${id}`}
				aria-current={active ? "true" : undefined}
				onClick={() => {
					onSelectSection(id);
					onClick?.();
				}}
				className={`${
					block ? "block px-3 py-2" : "px-3 py-1.5"
				} relative rounded-full text-[14px] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
					active
						? "text-[var(--pop-fg)] font-medium"
						: "text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg-alt)]"
				}`}>
				{/* The active pill glides from the previous link to this one */}
				{active && (
					<motion.span
						aria-hidden="true"
						layoutId={`nav-active-${group}`}
						className="absolute inset-0 bg-[var(--pop)]"
						style={{ borderRadius: 9999 }}
						transition={{ duration: 0.32, ease: EASE_OUT }}
					/>
				)}
				<span className="relative">{label}</span>
			</a>
		);
	};

	return (
		// reducedMotion="user": with prefers-reduced-motion, the pill jumps and the icon only fades.
		<MotionConfig reducedMotion="user">
		<header
			className={`tone-dark sticky top-0 z-40 border-b border-[var(--pop)]/40 bg-[var(--bg)]/90 transition-[box-shadow,backdrop-filter] duration-200 ${
				scrolled
					? "backdrop-blur-md shadow-[0_8px_24px_-16px_rgba(0,0,0,0.45)]"
					: "backdrop-blur-sm"
			}`}>
			<div className="max-w-[1160px] mx-auto h-[60px] px-4 sm:px-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
				{/* Empty left column balances the right one, so the section links sit in the true centre */}
				<span aria-hidden="true" />

				{/* Section links (wide screens) */}
				<nav aria-label="Page sections" className="hidden desk:flex items-center justify-center gap-0.5">
					{SITE_CONTENT.nav.map((item) => link(item.id, item.label, "bar"))}
				</nav>

				<div className="col-start-3 justify-self-end flex items-center gap-1 shrink-0">
					{themeButton}
					<button
						type="button"
						aria-expanded={menuOpen}
						aria-controls="top-menu"
						aria-label={
							menuOpen
								? SITE_CONTENT.ui.mobileMenuCloseLabel
								: SITE_CONTENT.ui.mobileMenuOpenLabel
						}
						onClick={() => setMenuOpen((v) => !v)}
						className={`desk:hidden ${iconBtn} text-[var(--text)]`}>
						<svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="w-[22px] h-[22px]">
							{menuOpen ? (
								<path d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
							) : (
								<path d="M2.5 4.5H13.5M2.5 8H13.5M2.5 11.5H13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
							)}
						</svg>
					</button>
				</div>
			</div>

			{/* Drop-down menu (narrow screens) */}
			{menuOpen && (
				<div
					id="top-menu"
					className="desk:hidden border-t border-[var(--border)] bg-[var(--bg)] px-4 py-3 max-h-[calc(100vh-60px)] overflow-y-auto">
					<nav aria-label="Page sections" className="grid gap-0.5">
						{SITE_CONTENT.nav.map((item) =>
							link(item.id, item.label, "menu", () => setMenuOpen(false), true)
						)}
					</nav>
				</div>
			)}
		</header>
		</MotionConfig>
	);
};
