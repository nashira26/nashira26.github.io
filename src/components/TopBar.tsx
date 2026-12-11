import React, { useEffect, useState } from "react";
import { SITE_CONTENT } from "../content";

interface TopBarProps {
	activeSection: string;
	onSelectSection: (id: string) => void;
	isDark: boolean;
	onToggleTheme: () => void;
}

const iconBtn =
	"w-11 h-11 rounded-[12px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg-alt)] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";

/** Sticky bar across the top: name, section links, social icons and theme toggle. */
export const TopBar: React.FC<TopBarProps> = ({
	activeSection,
	onSelectSection,
	isDark,
	onToggleTheme,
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
			{isDark ? (
				<svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="w-[22px] h-[22px]">
					<circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.5" />
					<path
						d="M8 1.5V3M8 13V14.5M1.5 8H3M13 8H14.5M3.4 3.4L4.5 4.5M11.5 11.5L12.6 12.6M12.6 3.4L11.5 4.5M4.5 11.5L3.4 12.6"
						stroke="currentColor"
						strokeWidth="1.5"
						strokeLinecap="round"
					/>
				</svg>
			) : (
				<svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="w-[22px] h-[22px]">
					<path
						d="M13.2 9.8A5.5 5.5 0 0 1 6.2 2.8a5.5 5.5 0 1 0 7 7Z"
						stroke="currentColor"
						strokeWidth="1.5"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
			)}
		</button>
	);

	const link = (id: string, label: string, onClick?: () => void, block = false) => {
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
				} rounded-full text-[14px] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
					active
						? "bg-[var(--pop)] text-[var(--pop-fg)] font-medium"
						: "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-alt)]"
				}`}>
				{label}
			</a>
		);
	};

	return (
		<header className="tone-dark sticky top-0 z-40 border-b border-[var(--pop)]/40 bg-[var(--bg)]/90 backdrop-blur-sm">
			<div className="max-w-[1160px] mx-auto h-[60px] px-4 sm:px-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
				{/* Empty left column balances the right one, so the section links sit in the true centre */}
				<span aria-hidden="true" />

				{/* Section links (wide screens) */}
				<nav aria-label="Page sections" className="hidden desk:flex items-center justify-center gap-0.5">
					{SITE_CONTENT.nav.map((item) => link(item.id, item.label))}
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
							link(item.id, item.label, () => setMenuOpen(false), true)
						)}
					</nav>
				</div>
			)}
		</header>
	);
};
